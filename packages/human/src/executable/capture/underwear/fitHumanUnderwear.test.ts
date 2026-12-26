import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { takeHumanProduct } from "../../takeHumanProduct";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { fitHumanUnderwear } from "./fitHumanUnderwear";

const { smallWoman, largeWoman, averageMan } = HUMAN_TEST_PEOPLE;

let compiler: AutoMovieCompiler | undefined;
const placements: ("execute" | "reuse")[] = [];
const steps: { name: string; type: "execute" | "reuse"; ms?: number }[] = [];
const sharedStore = useHumanTestSharedStore((): void => {
  compiler?.close();
});
beforeAll((): void => {
  compiler = new AutoMovieCompiler({
    shared: sharedStore.store(),
    observe({ name, type }, onComplete): void {
      if (type !== "execute" && type !== "reuse") return;
      if (name !== "human.layers" && name !== "garment.cut" && name !== "human.wearer") return;
      if (name === "human.layers") placements.push(type);
      if (!onComplete) steps.push({ name, type });
      else {
        const start = performance.now();
        onComplete(() => steps.push({ name, type, ms: performance.now() - start }));
      }
    },
  });
});

/** Compare the same non-neighbouring face pairs before and after rounding on a failed neutral fit. */
function inspectDraw(layer: IAutoMovieGarmentStretchFit.ILayer, drawn: Float32Array) {
  const { positions, indices } = layer;
  const measure = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(positions), indices: [...indices], uvs: null, normals: null, skin: null,
  });
  function inspect(points: Float32Array | Float64Array) {
    const { crossings } = measure(points);
    const transverse = crossings.filter(({ coplanar }) => !coplanar);
    const first = transverse[0];
    const corners = (face: number) => indices.slice(3 * face, 3 * face + 3).map((row) =>
      [row, ...points.subarray(3 * row, 3 * row + 3)]);
    return {
      transverse: transverse.length, coplanar: crossings.length - transverse.length,
      ...(first && { first, corners: [corners(first.triangle), corners(first.other)] }),
    };
  }
  const rounded = Float32Array.from(positions);
  return {
    name: layer.name, firstDrawMismatch: drawn.findIndex((point, i) => !Object.is(point, rounded[i])),
    fitted: inspect(positions), drawn: inspect(drawn),
  };
}

/**
 * The report judges the whole of each garment: its stretch in every direction of the
 * cloth, its clearance from the skin, and skin that no cloth reaches but across a hollow.
 */
describe.each(Object.entries({ smallWoman, largeWoman, averageMan }))("the sports set of the %s", (build, person): void => {
  test("covers its regions within the cloth's stretch and enters neither the skin nor the layer below", (): void => {
    const preparation: { name: string; type: "execute" | "reuse" }[] = [];
    const start = performance.now();
    const skin: IAutoMovieHumanPreparedSkin = prepareHumanMasterSkin(person, {
      observe({ name, type }): void {
        if ((type === "execute" || type === "reuse") &&
            (name === "human.test.masterSurface" || name === "human.test.masterSkin"))
          preparation.push({ name, type });
      },
    });
    const prepared = performance.now();
    placements.length = 0;
    steps.length = 0;
    const answer = fitHumanUnderwear(skin, { top: "bra", bottom: "boxerBriefs", color: "#124155" }, compiler);
    const fitted = performance.now();
    const fit: IAutoMovieGarmentStretchFit = takeHumanProduct("the fitted sports set", answer);
    const draw: Float32Array[] = fit.layers.map(({ positions }) => new Float32Array(positions.length));
    const ready = performance.now();
    const report: IAutoMovieGarmentStretchFit.IReport = fit.update(skin.bodyMesh.positions, draw, true);
    const updated = performance.now();
    const names: string[] = fit.layers.map(({ name }) => name);
    const crossings = !answer.success || !report.success
      ? fit.layers.map((layer, i) => inspectDraw(layer, draw[i]!))
      : undefined;
    // Placement includes all sewing and gravity work. These query spans
    // are part of the fit time. Inspect the failed drawing separately.
    console.info(JSON.stringify({
      build, preparation, steps, prepareMs: prepared - start, fitMs: fitted - prepared,
      updateMs: updated - ready, inspectMs: performance.now() - updated,
    }));
    const details: string = JSON.stringify({
      preparation, vertices: skin.bodyMesh.positions.length / 3, placements, names,
      layers: fit.layers.map(({ name, positions, indices }) => ({
        name, vertices: positions.length / 3, triangles: indices.length / 3,
      })),
      crossings,
      errors: answer.success ? [] : answer.errors, warnings: answer.warnings ?? [], report,
    });
    assert.ok(report.success, `${describeHumanGarmentCoverage(report)} ${details}`);
    assert.ok(answer.success, details);
    assert.deepEqual(preparation.map(({ name }) => name), ["human.test.masterSurface", "human.test.masterSkin"], details);
    assert.equal(placements.length, 1, details);
    assert.equal(steps.filter(({ name }) => name === "garment.cut").length, 2, details);
    assert.deepEqual(names, ["boxerBriefs", "bra"], details);
    for (const [index, layer] of fit.layers.entries())
      assert.deepEqual(draw[index], Float32Array.from(layer.positions));
    assert.deepEqual(report.regions.map(({ name }) => name).sort(), ["chest", "pelvis"]);
    for (const region of report.regions) {
      assert.ok(region.success && region.required > 0, details);
      assert.equal(region.reason, null, details);
      assert.equal(region.uncovered, 0, details);
      assert.equal(region.unresolved, 0, details);
    }
    assert.deepEqual(report.findings ?? [], [], details);
    assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [
      [null, "boxerBriefs"], [null, "bra"], ["boxerBriefs", "bra"],
    ], details);
    assert.deepEqual(report.contacts!.filter(({ gap }) => gap < 0), []);
    for (const { at, gap } of report.contacts!) {
      assert.ok(gap >= 0 && gap < Infinity, details);
      for (const coordinate of [at.x, at.y, at.z]) assert.ok(Math.abs(coordinate) < Infinity, details);
    }
  }, 900_000);
});
