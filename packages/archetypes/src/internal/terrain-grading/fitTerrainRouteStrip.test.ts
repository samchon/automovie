import type { AutoMovieRingPlacement, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ITerrainGradeSegment } from "./ITerrainGradeSegment";
import { fitTerrainRouteStrip } from "./fitTerrainRouteStrip";

const v = (x: number, z: number): IAutoMovieVector3 => ({ x, y: 0, z });
/** A 10 m segment along +X; with a 1 m radius its strip is x 0..10, z -1..1. */
const SEGMENT: ITerrainGradeSegment = { from: v(0, 0), to: v(10, 0), length: 10, fromLanding: 0, toLanding: 0 };
/** Parcel land x 0..20, z -5..5, its rim on the boundary. */
function land(x: number, z: number): AutoMovieRingPlacement {
  if (x < 0 || x > 20 || Math.abs(z) > 5) return "outside";
  return x === 0 || x === 20 || Math.abs(z) === 5 ? "boundary" : "inside";
}
function square(x0: number, z0: number, x1: number, z1: number): IAutoMovieVector3[] {
  return [v(x0, z0), v(x1, z0), v(x1, z1), v(x0, z1)];
}

test("admits a strip whose four corners stand on the land, the rim included", (): void => {
  assert.equal(fitTerrainRouteStrip(SEGMENT, 1, land, []), true);
  assert.equal(fitTerrainRouteStrip(SEGMENT, 5, land, []), true);
});

test("refuses a strip with a corner off the land", (): void => {
  assert.equal(fitTerrainRouteStrip(SEGMENT, 5.5, land, []), false);
  const past: ITerrainGradeSegment = { ...SEGMENT, from: v(15, 0), to: v(25, 0) };
  assert.equal(fitTerrainRouteStrip(past, 1, land, []), false);
});

test("refuses an obstruction overlapping the strip's area, and admits one that only touches its side", (): void => {
  assert.equal(fitTerrainRouteStrip(SEGMENT, 1, land, [square(4, -0.5, 6, 0.5)]), false);
  // A sliver 1 cm into the strip still covers area.
  assert.equal(fitTerrainRouteStrip(SEGMENT, 1, land, [square(4, 0.99, 6, 2)]), false);
  assert.equal(fitTerrainRouteStrip(SEGMENT, 1, land, [square(4, 1, 6, 2)]), true);
  assert.equal(fitTerrainRouteStrip(SEGMENT, 1, land, [square(4, 2, 6, 3)]), true);
});

test("measures a diagonal segment in its own frame", (): void => {
  // A 5 m segment along (0.6, 0.8): a hole centred 2 m beside its middle clears a 1 m radius.
  const diagonal: ITerrainGradeSegment = { from: v(2, -4), to: v(5, 0), length: 5, fromLanding: 0, toLanding: 0 };
  const beside: number[] = [3.5 + 2 * 0.8, -2 - 2 * 0.6];
  const hole = (size: number): IAutoMovieVector3[] =>
    square((beside[0] ?? NaN) - size, (beside[1] ?? NaN) - size, (beside[0] ?? NaN) + size, (beside[1] ?? NaN) + size);
  assert.equal(fitTerrainRouteStrip(diagonal, 1, land, [hole(0.5)]), true);
  assert.equal(fitTerrainRouteStrip(diagonal, 1, land, [hole(0.9)]), false);
});
