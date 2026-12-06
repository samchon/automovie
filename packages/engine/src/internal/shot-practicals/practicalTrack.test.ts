import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { practicalTrack } from "./practicalTrack";

describe("practicalTrack", (): void => {
  test("points a typed channel at the escaped light property and copies its times", (): void => {
    const times: number[] = [0, 0.5];
    const values: number[] = [1, 0.5, 0.25, 1, 0, 0];
    const track = practicalTrack("lamp/a~b", "color", times, values, "linear");
    assert.deepEqual(track, {
      channel: { kind: "pointer", pointer: "/lights/lamp~1a~0b/color", valueType: "vec3" },
      times: [0, 0.5],
      values,
      interpolation: "linear",
    });
    assert.notEqual(track.times, times);
    assert.equal(track.values, values);
  });

  test("an intensity track carries a scalar channel", (): void => {
    assert.deepEqual(practicalTrack("lamp", "intensity", [0], [1], "step").channel, {
      kind: "pointer",
      pointer: "/lights/lamp/intensity",
      valueType: "scalar",
    });
  });
});
