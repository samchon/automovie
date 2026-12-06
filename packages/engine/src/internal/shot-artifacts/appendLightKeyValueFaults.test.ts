import type {
  IAutoMovieConstraintViolation,
  IAutoMovieTrack,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendLightKeyValueFaults } from "./appendLightKeyValueFaults";

function rotation(values: number[], interpolation: IAutoMovieTrack["interpolation"]): IAutoMovieTrack {
  return {
    channel: { kind: "pointer", pointer: "/lights/key/rotation", valueType: "quaternion" },
    interpolation,
    times: [0, 1],
    values,
  };
}

function faults(track: IAutoMovieTrack, cubic: boolean): IAutoMovieConstraintViolation[] {
  const violations: IAutoMovieConstraintViolation[] = [];
  appendLightKeyValueFaults(track, "rotation", "$t", cubic, violations);
  return violations;
}

describe("appendLightKeyValueFaults", (): void => {
  test("a property without a whole-value rule reports nothing", (): void => {
    const violations: IAutoMovieConstraintViolation[] = [];
    appendLightKeyValueFaults(
      {
        channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
        interpolation: "linear",
        times: [0, 1],
        values: [-1, -2],
      },
      "intensity",
      "$t",
      false,
      violations,
    );
    assert.deepEqual(violations, []);
  });

  test("each non-unit keyframe is one range finding naming its key", (): void => {
    assert.deepEqual(faults(rotation([0, 0, 0, 1, 0, 0, 0, 2], "linear"), false), [
      {
        kind: "range",
        path: "$t.values",
        expected: "light rotation keyframe 1 must be a unit quaternion (length 1), but length was 2",
        value: [0, 0, 0, 2],
        severity: "error",
      },
    ]);
  });

  test("a cubic keyframe is judged by its value, never its tangents", (): void => {
    const tangent: number[] = [9, 9, 9, 9];
    assert.deepEqual(
      faults(rotation([...tangent, 0, 0, 0, 1, ...tangent, ...tangent, 0, 0, 0, 1, ...tangent], "cubicspline"), true),
      [],
    );
    assert.deepEqual(
      faults(rotation([...tangent, 0, 0, 0, 1, ...tangent, ...tangent, 0, 3, 0, 0, ...tangent], "cubicspline"), true).map(
        ({ value }) => value,
      ),
      [[0, 3, 0, 0]],
    );
  });

  test("a payload that is not whole keyframes states no keyframe to judge", (): void => {
    assert.deepEqual(faults(rotation([0, 0, 0, 2, 0], "linear"), false), []);
    assert.deepEqual(faults(rotation([], "linear"), false), []);
  });
});
