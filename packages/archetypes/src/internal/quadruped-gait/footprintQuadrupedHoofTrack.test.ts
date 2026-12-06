import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { footprintQuadrupedHoofTrack } from "./footprintQuadrupedHoofTrack";
import type { IQuadrupedHoofTrackCross } from "./IQuadrupedHoofTrackCross";
import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";

const LANDED: IAutoMovieTransform = { translation: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function stance(options: { lifted?: IAutoMovieTransform; across?: IQuadrupedHoofTrackCross }): IQuadrupedHoofTrackStance {
  return {
    duty: 0.5,
    touchdown: 0,
    release: 1,
    landed: { distance: 0, speed: 1, progress: 0, curvature: 0, reverse: false, placement: LANDED },
    travel: 1,
    ...options,
  };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-12, `${axis}: ${actual[axis]}`);
}

const REST: IAutoMovieVector3 = { x: 0.3, y: 0, z: 0.5 };

describe("footprintQuadrupedHoofTrack", (): void => {
  test("plants a straight stance's hoof half its travel ahead of the centred point", (): void => {
    near(footprintQuadrupedHoofTrack(REST, stance({})), { x: 0.3, y: 0.2, z: 1 });
    // Asked for 2 m, the hoof is centred no farther than half the travel.
    near(footprintQuadrupedHoofTrack(REST, stance({}), 2), { x: 0.3, y: 0.2, z: 1.5 });
  });

  test("moves only the crossing leg toward a two-track figure's side", (): void => {
    const across: IQuadrupedHoofTrackCross = { toward: 1, shift: 0.1 };
    near(footprintQuadrupedHoofTrack({ ...REST, x: -0.3 }, stance({ across })), { x: -0.2, y: 0.2, z: 1 });
    near(footprintQuadrupedHoofTrack(REST, stance({ across })), { x: 0.3, y: 0.2, z: 1 });
  });

  test("centres a turning stance's hoof between its landing and release neutral points at the landing height", (): void => {
    const lifted: IAutoMovieTransform = { ...LANDED, translation: { x: 0, y: 0.5, z: 1 } };
    near(footprintQuadrupedHoofTrack(REST, stance({ lifted })), { x: 0.3, y: 0.2, z: 1 });
  });
});
