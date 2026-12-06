import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { elevationQuadrupedHoofTrack } from "./elevationQuadrupedHoofTrack";

/** A neutral chain whose cannon runs from y 0.75 to y 0.25 above a hoof at 0.125. */
const CHAIN: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1.5, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0.75, z: 0 },
  { x: 0, y: 0.25, z: 0 },
  { x: 0, y: 0.125, z: 0 },
];

describe("elevationQuadrupedHoofTrack", (): void => {
  test("raises the toe to the landmark share of the cannon above the hoof endpoint", (): void => {
    // fore: 0.25 + 0.5 * (0.75 - 0.25) - 0.125; hind: 0.25 + 0.25 * 0.5 - 0.125.
    assert.equal(elevationQuadrupedHoofTrack(CHAIN, { fore: 0.5, hind: 0.25 }, true), 0.375);
    assert.equal(elevationQuadrupedHoofTrack(CHAIN, { fore: 0.5, hind: 0.25 }, false), 0.25);
  });

  test("reads the fetlock's own height above the hoof at share zero", (): void => {
    assert.equal(elevationQuadrupedHoofTrack(CHAIN, { fore: 0, hind: 0 }, true), 0.125);
  });
});
