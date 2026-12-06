import type {
  IAutoMovieCompilePracticalLightMotion,
  IAutoMoviePointLight,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePracticalLightTimes } from "./preparePracticalLightTimes";

const LIGHT: IAutoMoviePointLight = {
  id: "p",
  type: "point",
  transform: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  color: { r: 1, g: 1, b: 1, a: null, hex: null },
  intensity: 8,
  range: 12,
};

type Input = Omit<IAutoMovieCompilePracticalLightMotion, "prop" | "objectMotions">;

function input(over: Partial<Input> = {}): Input {
  return {
    id: "binding",
    duration: 2,
    light: LIGHT,
    emitter: { frame: LIGHT.transform },
    ...over,
  };
}

describe("preparePracticalLightTimes", (): void => {
  test("bakes zero, the end, the samples and the on bounds once each, ascending", (): void => {
    assert.deepEqual(
      preparePracticalLightTimes(
        input({ sampleTimes: [1.5, 0.5, 1.5, 2], on: { start: 0.25, end: 1 } }),
        true,
      ),
      [0, 0.25, 0.5, 1, 1.5, 2],
    );
  });

  test("a static prop needs no samples", (): void => {
    assert.deepEqual(preparePracticalLightTimes(input(), false), [0, 2]);
  });

  test("a negative zero sample is the same second as zero", (): void => {
    const times: number[] = preparePracticalLightTimes(
      input({ sampleTimes: [-0, 1] }),
      true,
    );
    assert.deepEqual(times, [0, 1, 2]);
    assert.ok(Object.is(times[0], 0));
  });

  // Each refusal is checked in the documented order: the first failing one
  // is reported even when a later one also fails.
  for (const [name, over, moving, message] of [
    ["a zero duration", { duration: 0, light: { ...LIGHT, intensity: -1 } }, false, "practical light duration must be positive"],
    [
      "a negative intensity",
      { light: { ...LIGHT, intensity: -1 }, on: { start: 1, end: 1 } },
      false,
      "practical light intensity must be nonnegative",
    ],
    ["an empty on interval", { on: { start: 1, end: 1 } }, true, "practical light interval must satisfy 0 <= start < end <= duration"],
    ["an on interval past the end", { on: { start: 1, end: 3 } }, false, "practical light interval must satisfy 0 <= start < end <= duration"],
    ["a moving prop without samples", { sampleTimes: [] }, true, "practical light sample times are required for a moving prop"],
    ["a sample past the end", { sampleTimes: [2.5] }, true, "practical light sample times must lie in [0, duration]"],
    ["a sample before zero", { sampleTimes: [-0.1] }, false, "practical light sample times must lie in [0, duration]"],
  ] as const)
    test(`refuses ${name}`, (): void => {
      assert.throws(
        (): number[] => preparePracticalLightTimes(input(over as Partial<Input>), moving),
        { message },
      );
    });
});
