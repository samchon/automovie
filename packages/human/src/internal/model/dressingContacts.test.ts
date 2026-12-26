import assert from "node:assert/strict";

import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentStretchFit,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";
import { test } from "vitest";

import { bindDressingFit } from "./bindDressingFit";
import { placeDressingLayers } from "./placeDressingLayers";

/** A square of skin 1 m wide that faces +Z. */
const skin: IAutoMovieModelProducts["wearer"] = {
  positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3], joints: {},
};
const cut: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [] }, outlines: [], solution: {}, seams: [], closures: [],
  density: 1, holds: [], sites: [], folds: [], overlays: [],
  placements: { panel: { pivot: { x: 0, y: 0 }, translation: { x: 0, y: 0, z: 0 }, turn: { y: 0, z: 0 } } },
  topology: {
    flat: [{ x: 0.3, y: 0.1 }, { x: 0.8, y: 0.1 }, { x: 0.8, y: 0.6 }],
    panels: ["panel", "panel", "panel"], particles: [0, 1, 2], indices: [0, 1, 2],
    masses: [1 / 24, 1 / 24, 1 / 24], seams: [], rims: [],
  },
};
const layers = ["shirt", "jacket", "coat"].map(
  (id, i): IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer> => ({
    id, garment: { type: "reference", target: "garment", id: "cut" }, color: "#ff0000",
    fabric: { id: "synthetic", density: 1, thickness: 0.002, warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 },
    at: { x: 0, y: 0, z: 0.01 * (i + 1) }, clearance: 0.001, stretch: 0.01,
  }));

test("a body and three layers move together, and every pair keeps its gap", (): void => {
  const placed = placeDressingLayers(skin, layers, [cut, cut, cut], {});
  assert.ok(placed.success);
  const fit = bindDressingFit(skin, layers, placed.value, undefined, undefined, undefined, AutoMoviePhysicsGarment);
  assert.ok(fit.success);
  const buffers = layers.map(() => new Float32Array(9));
  for (let frame: number = 0; frame <= 8; ++frame) {
    const [s, c] = [Math.sin(frame / 5), Math.cos(frame / 5)];
    const posed: number[] = [];
    for (let i: number = 0; i < 12; i += 3) {
      const [x, y] = [skin.positions[i]!, skin.positions[i + 1]!];
      posed.push(c * x + frame, y, -s * x);
    }
    const report: IAutoMovieGarmentStretchFit.IReport = fit.value.update(posed, buffers, true);
    assert.ok(report.success, JSON.stringify(report.findings));
    assert.deepEqual(report.contacts!.map(({ inner, outer }) => [inner, outer]), [
      [null, "shirt"], [null, "jacket"], ["shirt", "jacket"],
      [null, "coat"], ["shirt", "coat"], ["jacket", "coat"],
    ]);
    // A cloth 2 mm thick takes 1 mm off for itself and 1 mm for a cloth beneath it.
    for (const [i, gap] of [0.009, 0.019, 0.008, 0.029, 0.018, 0.008].entries())
      assert.ok(Math.abs(report.contacts![i]!.gap - gap) < 1e-6, `${frame} ${i}: ${report.contacts![i]!.gap}`);
    // The same pose again returns the same report, and one that is only drawn measures none.
    assert.deepEqual(fit.value.update(posed, buffers, true), report);
    posed[0]! -= 1e-3;
    assert.equal("contacts" in fit.value.update(posed, buffers), false);
    assert.equal(fit.value.update(posed, buffers, true).contacts!.length, 6);
  }
});

test("a layer that crosses the one beneath it is reported below zero", (): void => {
  // The jacket is the smaller patch, so all of it lies over the shirt.
  const small: IAutoMovieGarmentCut = { ...cut, topology: {
    ...cut.topology!, flat: [{ x: 0.6, y: 0.2 }, { x: 0.7, y: 0.2 }, { x: 0.7, y: 0.3 }],
  } };
  const placed = placeDressingLayers(skin, layers.slice(0, 2), [cut, small], {});
  assert.ok(placed.success);
  const [shirt, jacket] = placed.value;
  // Its last corner hangs 5 mm under the shirt.
  jacket!.surface.mesh.positions[8] = 0.005;
  const fit = bindDressingFit(skin, layers.slice(0, 2), [shirt!, jacket!], undefined, undefined, undefined,
    AutoMoviePhysicsGarment);
  assert.ok(fit.success);
  const report = fit.value.update(skin.positions, [new Float32Array(9), new Float32Array(9)], true);
  assert.equal(report.success, false);
  const contact = report.contacts!.find(({ inner }) => inner === "shirt")!;
  assert.ok(Math.abs(contact.gap + 0.007) < 1e-6, `${contact.gap}`);
  assert.ok(Math.abs(contact.at.z - 0.005) < 1e-6);
  assert.equal(fit.value.update(skin.positions, [new Float32Array(9), new Float32Array(9)], true).contacts!.length, 3);
});

test("the solver carries a sewn garment over a skin that bends, and without one this is told", (): void => {
  const placed = placeDressingLayers(skin, layers.slice(0, 1), [cut], {});
  assert.ok(placed.success);
  // A garment of two pieces is sewn.
  const sewn = placed.value.map((layer) => ({
    ...layer, cut: { ...layer.cut, pattern: { ...layer.cut.pattern, panels: [{}, {}] as never } },
  }));
  const bent: number[] = Array.from(skin.positions, (value, i) => i === 2 ? value + 0.01 : value);
  const update = (solver?: typeof AutoMoviePhysicsGarment): IAutoMovieGarmentStretchFit.IReport => {
    const fit = bindDressingFit(skin, layers.slice(0, 1), sewn, undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    return fit.value.update(bent, [new Float32Array(9)]);
  };
  assert.ok(update(AutoMoviePhysicsGarment).success);
  assert.match(update().findings!.join(), /needs a solver/u);
});

test("without a solver nothing is measured", (): void => {
  const placed = placeDressingLayers(skin, layers.slice(0, 1), [cut], {});
  assert.ok(placed.success);
  const fit = bindDressingFit(skin, layers.slice(0, 1), placed.value, undefined);
  assert.ok(fit.success);
  assert.equal("contacts" in fit.value.update(skin.positions, [new Float32Array(9)], true), false);
});

for (const shift of [0, 2]) {
  test(`contact demand preserves the checked layers at translation ${shift}`, (): void => {
    const pair = layers.slice(0, 2);
    const placed = placeDressingLayers(skin, pair, [cut, cut], {});
    assert.ok(placed.success);
    // A held panel needs a clearance check even when its bounds are disjoint.
    const held = placed.value.map((layer) => ({
      ...layer, cut: { ...layer.cut, holds: [{ opening: "rim" }] },
    }));
    let checks: number = 0;
    const prepared: boolean[] = [];
    const measured: boolean[] = [];
    const solver: IAutoMovieGarmentSolver = {
      ...AutoMoviePhysicsGarment,
      prepareClearance(props) {
        ++checks;
        return AutoMoviePhysicsGarment.prepareClearance(props);
      },
      prepareGap(props) {
        prepared.push(props.solid);
        const gap = AutoMoviePhysicsGarment.prepareGap(props);
        return (cloth) => {
          measured.push(props.solid);
          return gap(cloth);
        };
      },
    };
    const fit = bindDressingFit(skin, pair, held, undefined, undefined, undefined, solver);
    assert.ok(fit.success);
    const pose: number[] = Array.from(skin.positions, (v, i) => i % 3 === 0 ? v + shift : v);
    const buffers = pair.map(() => new Float32Array(9));
    const plain = fit.value.update(pose, buffers);
    assert.ok(plain.success, JSON.stringify(plain));
    assert.deepEqual([checks, prepared, measured], [2, [], []]);
    const draw = buffers.map((buffer) => buffer.slice());
    const contact = fit.value.update([...pose], buffers, true);
    const fresh = bindDressingFit(skin, pair, held, undefined, undefined, undefined, AutoMoviePhysicsGarment);
    assert.ok(fresh.success);
    assert.deepEqual(contact, fresh.value.update(pose, pair.map(() => new Float32Array(9)), true));
    assert.deepEqual(contact.contacts?.map(({ inner, outer }) => [inner, outer]), [
      [null, "shirt"], [null, "jacket"], ["shirt", "jacket"],
    ]);
    const original = structuredClone(contact);
    (contact.contacts![0]!.at as { x: number }).x = 100;
    buffers[0]!.fill(100);
    const failed = fit.value.update(pose, buffers.slice(1), true);
    assert.deepEqual(failed, { success: false, findings: ["2 garments need a buffer each, and 1 were given."], regions: [] });
    const unrequested = fit.value.update(pose, buffers);
    assert.deepEqual(buffers, draw);
    assert.deepEqual(fit.value.update(pose, buffers, true), original);
    assert.deepEqual({ checks, prepared, measured, unrequested }, {
      checks: 2, prepared: [true, false], measured: [true, true, false], unrequested: plain,
    });
    const moved = pose.map((v, i) => i % 3 === 0 ? v + 1 : v);
    const after = fit.value.update(moved, buffers, true);
    assert.deepEqual(after, fresh.value.update(moved, pair.map(() => new Float32Array(9)), true));
    assert.notDeepEqual(buffers, draw);
    assert.deepEqual([checks, prepared, measured], [
      4, [true, false, true, false], [true, true, false, true, true, false],
    ]);
  });
}
