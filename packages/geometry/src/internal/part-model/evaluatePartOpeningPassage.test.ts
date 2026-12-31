import type { IAutoMoviePhysicalShape } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { evaluatePartOpeningPassage } from "./evaluatePartOpeningPassage";
import { resolvePartSpace } from "./resolvePartSpace";

const OPEN = { left: 90, right: -90 };

function install(
  options?: Parameters<typeof saloonSpace>[1],
): IAutoMovieGeometryPartSpaceCompiled.IOpening {
  const { success, value } = resolvePartSpace({ space: saloonSpace("plan", options) });
  assert.ok(success);
  return value.openings[0]!;
}

function free(...input: Parameters<typeof evaluatePartOpeningPassage>): number {
  const { success, value } = evaluatePartOpeningPassage(...input);
  assert.ok(success);
  return value.reduce(
    (sum, ring) => sum + measurePlanarArea(ring.map(([x, y]) => ({ x, y }))),
    0,
  );
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("evaluatePartOpeningPassage", () => {
  it("keeps individual XY candidates when large world coordinates cancel in the wall frame", () => {
    const opening = {
      worldFrame: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0.1375624048859627, z: 0, w: 0.9904931018245359 },
        scale: { x: 1, y: 1, z: 1 },
      },
      basePassage: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]] as const,
    };
    for (const scale of [0.5, 1]) {
      const boxes = Array.from({ length: 5 }, (_, i): IAutoMoviePhysicalShape => ({
        id: String(i), kind: "box", material: "wood",
        halfExtents: { x: 0.375, y: 0.5, z: 0.5 },
        transform: {
          position: { x: 2725092262198797.5 * scale, y: 1, z: 9621531695239808 * scale },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      }));
      const expected = boxes.flatMap((box) => AutoMovieGeometryModel.prepareOpeningBlockers([box])(opening));
      assert.equal(expected.length, boxes.length);
      assert.deepEqual(AutoMovieGeometryModel.prepareOpeningBlockers(boxes)(opening), expected);
    }
  });

  it("prepares space solids once across wall frames and keeps the round silhouette margin", () => {
    const opening = install();
    for (const count of [8, 16]) {
      let reads: number = 0;
      const shapes = Array.from({ length: count }, (_, i): IAutoMoviePhysicalShape => ({
        id: String(i),
        kind: "sphere",
        radius: 0.1,
        material: "wood",
        get transform() {
          ++reads;
          // In the rotated wall, z = 2.5505 falls just inside the circumscribed ring.
          return {
            position: { x: i, y: 1, z: i % 2 === 0 ? 2.5505 : 2.56 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          };
        },
      }));
      const select = AutoMovieGeometryModel.prepareOpeningBlockers(shapes);
      for (let i = 0; i < 4; ++i) {
        assert.deepEqual(select(opening).map(({ id }) => id),
          shapes.filter((_, k) => k % 2 === 0).map(({ id }) => id));
        assert.deepEqual(select({ ...opening, basePassage: [] }), []);
      }
      assert.equal(reads, count);
    }
  });

  it("reuses one prepared passage across moving leaves and isolates invalid states", () => {
    const opening = install();
    let builds: number = 0;
    let reads: number = 0;
    const crate: IAutoMoviePhysicalShape = {
      id: "crate", kind: "box", material: "wood",
      halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      get transform() {
        ++reads;
        return { position: { x: 3.5, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
      },
    };
    const fixed = { ...crate };
    reads = 0;
    const at = AutoMovieGeometryModel.preparePartOpeningPassage({
      ...opening,
      get compiled() {
        ++builds;
        return opening.compiled;
      },
    }, [crate]);
    const states: readonly Readonly<Record<string, number>>[] =
      [{}, OPEN, { right: -92 }, { invalid: 1 }, {}, OPEN];
    for (const state of states) {
      assert.deepEqual(at(state), evaluatePartOpeningPassage(opening, state, [fixed]));
    }
    assert.equal(builds, 1);
    assert.equal(reads, 1);
  });

  it("counts a carried solid only where it reaches the wall or the leaves", () => {
    const opening = install();
    // The wall stands at x = 4 with the opening's middle at z = 2, and +Z of it is world +X.
    const crate = (x: number): IAutoMoviePhysicalShape => ({
      id: "crate",
      kind: "box",
      material: "wood",
      halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: { x, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const whole: number = 0.86 * 1.2;
    near(free(opening, OPEN), whole);
    near(free(opening, OPEN, [crate(4)]), whole - 0.04);
    // Both leaves open to -Z, 0.45 m into the hall. On the other side only the wall's 0.1 m stand.
    near(free(opening, OPEN, [crate(3.5)]), whole - 0.04);
    near(free(opening, OPEN, [crate(3.4)]), whole);
    near(free(opening, OPEN, [crate(4.15)]), whole - 0.04);
    near(free(opening, OPEN, [crate(4.5)]), whole);
  });

  it("takes the whole cut where the installation names no passage", () => {
    // Shut, the leaves cover 1.2 m of the 2 m, and 0.4 m stay free below and above them.
    const { success, value } = evaluatePartOpeningPassage(
      install({ fills: { passage: undefined } }),
      {},
    );
    assert.ok(success);
    assert.equal(value.length, 2);
    for (const ring of value)
      near(measurePlanarArea(ring.map(([x, y]) => ({ x, y }))), 0.9 * 0.4);
  });

  it("ends at the wall where the site of the passage is wider than the cut", () => {
    const opening = install({
      fills: { cut: [[-0.3, 0], [0.3, 0], [0.3, 2], [-0.3, 2]] },
    });
    near(
      measurePlanarArea(opening.basePassage.map(([x, y]) => ({ x, y }))),
      0.9 * 1.2,
    );
    near(free(opening, OPEN), 0.6 * 1.2);
  });

  it("keeps preview polygons on out-of-range control while reporting errors and fixed findings", () => {
    const opening = install({ fills: { controls: ["left"] } });
    const unknown = evaluatePartOpeningPassage(opening, { right: 10 });
    assert.ok(!unknown.success);
    assert.deepEqual(unknown.errors.map((error) => error.kind), ["reference"]);
    assert.ok(unknown.value !== null);

    const clamped = evaluatePartOpeningPassage(opening, { left: 91 });
    assert.ok(!clamped.success);
    assert.deepEqual(clamped.errors.map((error) => error.kind), ["range"]);
    // Clamped preview polygons are still computable alongside the range finding.
    assert.ok(clamped.value !== null && clamped.value.length > 0);
  });

  it("skips round polygon hulls for blockers outside depth or plan bounds", async () => {
    const { projectPhysicalShapeToXY } = await import("./projectPhysicalShapeToXY");
    const { identity } = await import("../rigid-transforms/transform/identity");
    const window = { near: -0.2, far: 0.2, left: -0.5, right: 0.5, bottom: 0, top: 2 };
    // Distant in Z -> empty ring, exact Z depth preserved, zero hull built.
    const farBall: IAutoMoviePhysicalShape = {
      id: "far-ball",
      kind: "sphere",
      material: "wood",
      radius: 0.25,
      transform: { position: { x: 0, y: 1, z: 5 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const skippedZ = projectPhysicalShapeToXY(farBall, identity(), window);
    assert.deepEqual(skippedZ.ring, []);
    near(skippedZ.near, 4.75);
    near(skippedZ.far, 5.25);

    // Distant in X -> empty ring, zero hull built.
    const farSide: IAutoMoviePhysicalShape = {
      ...farBall,
      id: "far-side",
      transform: { position: { x: 3, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    assert.deepEqual(projectPhysicalShapeToXY(farSide, identity(), window).ring, []);

    // Near capsule overlapping both depth and plan -> full 24-sided hull built.
    const nearCapsule: IAutoMoviePhysicalShape = {
      id: "near-cap",
      kind: "capsule",
      material: "wood",
      radius: 0.1,
      halfLength: 0.3,
      transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const hit = projectPhysicalShapeToXY(nearCapsule, identity(), window);
    assert.ok(hit.ring.length >= 24);
    const opening = install();
    const whole: number = 0.86 * 1.2;
    near(free(opening, OPEN, [farBall, farSide]), whole);
  });

  it("prunes distant solids via BVH in prepareOpeningBlockers while preserving declaration order and grazing margin", async () => {
    const { ROUND_POLYGON_PAD_SHARE } = await import("./ROUND_POLYGON_PAD_SHARE");
    const opening = install();
    for (const distantCount of [16, 32]) {
      const shapes: IAutoMoviePhysicalShape[] = [];
      // Place two matching solids at indices 0 and distantCount+1 with distant solids between them.
      const grazingZ: number = 2.45 + 0.1 * (1 + ROUND_POLYGON_PAD_SHARE * 0.5);
      const outsideZ: number = 2.45 + 0.1 * (1 + ROUND_POLYGON_PAD_SHARE * 1.5);
      shapes.push({
        id: "grazing-in",
        kind: "sphere",
        radius: 0.1,
        material: "wood",
        transform: { position: { x: 4, y: 1, z: grazingZ }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      for (let i: number = 0; i < distantCount; ++i) {
        shapes.push({
          id: `far-${i}`,
          kind: "box",
          halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
          material: "wood",
          transform: { position: { x: 4, y: 1, z: 20 + i * 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        });
      }
      shapes.push({
        id: "grazing-out",
        kind: "sphere",
        radius: 0.1,
        material: "wood",
        transform: { position: { x: 4, y: 1, z: outsideZ }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      shapes.push({
        id: "center-hit",
        kind: "box",
        halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
        material: "wood",
        transform: { position: { x: 4, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      const select = AutoMovieGeometryModel.prepareOpeningBlockers(shapes);
      assert.deepEqual(
        select(opening).map(({ id }) => id),
        ["grazing-in", "center-hit"],
      );
    }
  });

  it("pre-projects fixed root-link opening solids once across repeated state reads for N vs 2N fixed solids", () => {
    const baseOpening = install();
    for (const fixedCount of [8, 16]) {
      let fixedTransformReads: number = 0;
      const extraSolids: Record<string, readonly IAutoMoviePhysicalShape[]> = {};
      const extraLinks: Record<string, string> = {};
      for (let i: number = 0; i < fixedCount; ++i) {
        const partId: string = `fixed_trim_${i}`;
        extraLinks[partId] = baseOpening.compiled.rootLink;
        extraSolids[partId] = [
          {
            id: partId,
            kind: "box",
            material: "wood",
            halfExtents: { x: 0.01, y: 0.01, z: 0.01 },
            get transform() {
              ++fixedTransformReads;
              // Far outside the passable window so area is unchanged, still exercises projection.
              return { position: { x: 50 + i, y: 50, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
            },
          },
        ];
      }
      const augmented: IAutoMovieGeometryPartSpaceCompiled.IOpening = {
        ...baseOpening,
        compiled: {
          ...baseOpening.compiled,
          solids: { ...baseOpening.compiled.solids, ...extraSolids },
          links: { ...baseOpening.compiled.links, ...extraLinks },
        },
      };
      const query = AutoMovieGeometryModel.preparePartOpeningPassage(augmented);
      // Preparation projects each fixed root-link solid exactly once.
      assert.equal(fixedTransformReads, fixedCount);
      for (const state of [{}, OPEN, { left: 45, right: -45 }, OPEN, {}]) {
        const res = query(state);
        assert.ok(res.success);
        assert.deepEqual(res, evaluatePartOpeningPassage(baseOpening, state));
      }
      // Repeated state evaluations must NOT re-project fixed root-link solids.
      assert.equal(fixedTransformReads, fixedCount);
    }
  });
});
