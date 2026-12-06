import type {
  AutoMovieLightProperty,
  IAutoMovieConstraintViolation,
  IAutoMovieTrack,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { animatedLightProperties } from "../animation-channels/animatedLightProperties";
import { appendCubicLightValueBounds } from "./appendCubicLightValueBounds";

function intensity(values: number[], times: number[] = [0, 1]): IAutoMovieTrack {
  return {
    channel: { kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" },
    interpolation: "cubicspline",
    times,
    values,
  };
}

function check(track: IAutoMovieTrack, property: AutoMovieLightProperty = "intensity"): IAutoMovieConstraintViolation[] {
  const violations: IAutoMovieConstraintViolation[] = [];
  const { bounds, valueType } = animatedLightProperties[property];
  appendCubicLightValueBounds(track, property, bounds, valueType, "$t", violations);
  return violations;
}

describe("appendCubicLightValueBounds", (): void => {
  test("a flat segment between in-range keys admits nothing, whatever its unused tangents", (): void => {
    assert.deepEqual(check(intensity([-5, 1, 0, 0, 1, -5])), []);
  });

  test("an out-of-range key is reported at its value index and skips the interior search", (): void => {
    assert.deepEqual(
      check(intensity([0, -1, -40, 0, 1, 0])).map(({ path, expected }) => [path, expected]),
      [["$t.values[1]", "light intensity must be >= 0, but was -1"]],
    );
  });

  test("an interior Hermite dip below the bound is found at its extremum", (): void => {
    // p0 = p1 = 0.5 and m0 = -4 over one second: h(u) = 0.5 - 4(u^3 - 2u^2 + u),
    // whose interior minimum is at u = 1/3 with value 0.5 - 16/27.
    const [finding, ...rest] = check(intensity([0, 0.5, -4, 0, 0.5, 0]));
    assert.deepEqual(rest, []);
    assert.equal(finding?.kind, "range");
    assert.equal(finding?.path, "$t.values");
    assert.ok(Math.abs((finding?.value as number) - (0.5 - 16 / 27)) <= 1e-12);
    assert.match(finding?.expected ?? "", /^light intensity cubicspline segment 0 component 0 leaves its documented range at t=0\.333/);
  });

  test("a shallower dip that stays in range admits nothing", (): void => {
    // m0 = -2 gives 0.5 - 8/27 > 0 at the same extremum.
    assert.deepEqual(check(intensity([0, 0.5, -2, 0, 0.5, 0])), []);
  });

  test("a malformed payload or clock is left to the shared shape gate", (): void => {
    assert.deepEqual(check(intensity([0, -1, 0, 0, -1])), []);
    assert.deepEqual(check(intensity([0, -1, 0, 0, -1, 0], [1, 1])), []);
    assert.deepEqual(check(intensity([], [])), []);
  });

  test("a quaternion's interior is renormalized at playback, so only its keys are judged", (): void => {
    const tangent: number[] = [9, 9, 9, 9];
    const unit: number[] = [0, 0, 0, 1];
    assert.deepEqual(
      check(
        {
          channel: { kind: "pointer", pointer: "/lights/key/rotation", valueType: "quaternion" },
          interpolation: "cubicspline",
          times: [0, 1],
          values: [...tangent, ...unit, ...tangent, ...tangent, ...unit, ...tangent],
        },
        "rotation",
      ),
      [],
    );
  });
});
