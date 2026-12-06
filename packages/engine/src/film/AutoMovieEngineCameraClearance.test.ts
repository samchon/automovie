import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineCameraClearance } from "../index";

test("sectionPlaneDistance is the signed distance of a point from a section plane along its normal", (): void => {
  const plane = { point: { x: 0, y: 1, z: 0 }, normal: { x: 0, y: 2, z: 0 } };
  assert.deepEqual(
    [
      AutoMovieEngineCameraClearance.autoMovieSectionPlaneDistance(plane, {
        x: 3,
        y: 4,
        z: 5,
      }),
      AutoMovieEngineCameraClearance.autoMovieSectionPlaneDistance(plane, {
        x: 0,
        y: -1,
        z: 7,
      }),
      AutoMovieEngineCameraClearance.autoMovieSectionPlaneDistance(plane, {
        x: 9,
        y: 1,
        z: 9,
      }),
    ],
    [3, -2, 0],
    "signed distances along the normal",
  );
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineCameraClearance.autoMovieSectionPlaneDistance(
          { point: plane.point, normal: { x: 0, y: 0, z: 0 } },
          plane.point,
        ),
      "non-zero",
    ),
    true,
    "a zero normal is refused",
  );
});
