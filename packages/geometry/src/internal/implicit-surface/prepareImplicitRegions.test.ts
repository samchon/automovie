import type { IAutoMovieImplicitRegion, IAutoMovieResolvedBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";
import { measureRegionOverlap } from "./measureRegionOverlap";
import { prepareImplicitRegions } from "./prepareImplicitRegions";
import { prepareRegionOverlaps } from "./prepareRegionOverlaps";

type Excess = (x: number, y: number) => readonly [value: number, alongX: number, alongY: number];

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const at = (bone: string, x: number, y: number = 0): IAutoMovieResolvedBone => ({
  bone, localRotation: STILL, worldPosition: { x, y, z: 0 }, worldRotation: STILL,
});
const field = (bounds: readonly number[]): IAutoMovieImplicitRegion => ({
  centres: [], alphas: [], betas: [], radius: 1, bounds: [...bounds],
});

/** An index over regions without any faces. */
const facelessIndex = (gridOf: IImplicitRegionIndex["gridOf"]): IImplicitRegionIndex => ({
  gridOf, geodesicToPartner: () => null, regionTrisOf: () => null, surfaceFactoryOf: () => null, restSurfaceOf: () => null,
});

/** Push one vertex out of a partner that is known by its field alone, which a link has moved. */
function push(
  excess: Excess,
  rest: readonly number[],
  x: number,
  y: number,
): { readonly shift: readonly number[]; readonly short: number | undefined } {
  const wide: IAutoMovieImplicitRegion = field([-4, -4, -4, 4, 4, 4]);
  const projector = prepareImplicitRegions({
    regions: [wide, wide], carriers: [0, 1], pairs: [[0, 1]], restBones: [at("own", 0), at("other", 0)],
    restPositions: rest, vertexRegions: [0], clearance: 0,
  }, facelessIndex((region) => (x, y, _, gradient) => {
    // The own field is level, so the excess over the crease is the one of the partner.
    const [value, alongX, alongY]: ReturnType<Excess> = region === 0 ? [0, 0, 0] : excess(x, y);
    gradient?.set([alongX, alongY, 0]);
    return 0.5 + value;
  })).instantiate();
  assert.ok(projector.place([at("own", 0), at("other", x, y)]));
  const { vertices, shifts, short } = projector.project(rest);
  assert.deepEqual([...vertices], [0]);
  return { shift: [...shifts], short };
}

describe("prepareImplicitRegions", (): void => {
  test("a march without a depth follows a way that curves down to the crease", (): void => {
    // The crease is the ellipse x^2 + 4 y^2 = 1/4. The vertex rests in its middle and is read at (1, 1/2) in the pose.
    const { shift, short } = push((x, y) => [x * x + 4 * y * y - 1 / 4, 2 * x, 8 * y], [0, 0, 0], -1, -0.5);
    const [x, y] = [1 + shift[0]!, 0.5 + shift[1]!];
    // A last step below a micrometre leaves no more than that times the greatest slope on the crease, 2.
    assert.ok(Math.abs(x * x + 4 * y * y - 1 / 4) <= 4e-6, `${x}, ${y}`);
    assert.equal(shift[2], 0);
    // The straight way along the first slope, (1, 2), would have no part across it.
    assert.ok(Math.abs(2 * shift[0]! - shift[1]!) / Math.sqrt(5) > 0.1, `${shift}`);
    assert.equal(short, undefined);
  });

  test("a march without a depth ends in a dead end and tells how deep the vertex stays", (): void => {
    // The excess falls to 1/4 in the valley x = 0 and rises behind it. Far off, where the vertex rests, there is none.
    const { shift, short } = push(
      (x) => x < -1 ? [-1, 0, 0] : [Math.abs(x) + 1 / 4, x < 0 ? -1 : 1, 0], [-2, 0, 0], -2.5, 0,
    );
    // It is read at 1/2 and goes half a metre down, where the crease still lies 1/4 m off along the slope of 1.
    assert.deepEqual(shift, [-0.5, 0, 0]);
    assert.equal(short, 0.25);
  });

  test("two field boxes that only touch are read, and have no overlap beyond the rounding", (): void => {
    const regions: IAutoMovieImplicitRegion[] = [field([0, 0, 0, 1, 1, 1]), field([0, 0, 0, 1, 1, 1])];
    const rest: IAutoMovieResolvedBone[] = [at("one", 0), at("two", 0)];
    assert.equal(measureRegionOverlap([0, 0, 0, 1, 1, 1, 1, 0, 0, 2, 1, 1], 0, 1), 0);
    const read = prepareRegionOverlaps({ regions, carriers: ["one", "two"], pairs: [[0, 1]] }, rest);
    const projector = prepareImplicitRegions({
      regions, carriers: [0, 1], pairs: [[0, 1]], restBones: rest, restPositions: [], vertexRegions: [], clearance: 0,
    }, facelessIndex(() => () => 0)).instantiate();
    const overlap: Float64Array = new Float64Array(1);
    for (const [shift, expected, met] of [[0.75, 0.25, true], [1, 0, true], [-1, 0, true], [1.25, 0, false]] as const) {
      const posed: IAutoMovieResolvedBone[] = [at("one", 0), at("two", shift)];
      overlap[0] = 1;
      read(posed, overlap);
      const found: number = overlap[0]!;
      // The boxes grow by some hundred roundings of their reach, never less.
      assert.ok(found >= expected && found < expected + 1e-12, `${shift}: ${found}`);
      assert.equal(projector.place(posed), met, `${shift}`);
    }
  });
});
