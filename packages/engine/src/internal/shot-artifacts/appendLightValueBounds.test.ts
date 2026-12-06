import type {
  AutoMovieLightProperty,
  IAutoMovieConstraintViolation,
  IAutoMovieTrack,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { appendLightValueBounds } from "./appendLightValueBounds";

function scalar(property: AutoMovieLightProperty, values: number[], interpolation: IAutoMovieTrack["interpolation"] = "linear"): IAutoMovieTrack {
  return {
    channel: { kind: "pointer", pointer: `/lights/key/${property}`, valueType: "scalar" },
    interpolation,
    times: interpolation === "cubicspline" ? [0, 1] : values.map((_: number, i: number): number => i),
    values,
  };
}

function check(property: AutoMovieLightProperty, track: IAutoMovieTrack): [string, string][] {
  const violations: IAutoMovieConstraintViolation[] = [];
  appendLightValueBounds(track, property, "$t", violations);
  return violations.map(({ path, expected }): [string, string] => [path, expected]);
}

describe("appendLightValueBounds", (): void => {
  test("each linear key is held to the property's documented range at its index", (): void => {
    assert.deepEqual(check("intensity", scalar("intensity", [1, -1])), [
      ["$t.values[1]", "light intensity must be >= 0, but was -1"],
    ]);
    assert.deepEqual(check("coneAngle", scalar("coneAngle", [0, 90])), [
      ["$t.values[0]", "light coneAngle must be within (0, 90], but was 0"],
    ]);
  });

  test("a cubicspline payload bounds its key values, never its tangents", (): void => {
    assert.deepEqual(check("intensity", scalar("intensity", [-5, 1, 0, 0, 1, -5], "cubicspline")), []);
  });

  test("a linear rotation key is held to unit length as a whole", (): void => {
    assert.deepEqual(
      check("rotation", {
        channel: { kind: "pointer", pointer: "/lights/key/rotation", valueType: "quaternion" },
        interpolation: "linear",
        times: [0],
        values: [0, 0, 0.5, 0.5],
      }).map(([path]) => path),
      ["$t.values"],
    );
  });
});
