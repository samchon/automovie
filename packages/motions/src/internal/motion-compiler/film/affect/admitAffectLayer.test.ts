import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPulses,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitAffectLayer } from "./admitAffectLayer";

const NOD: IAutoMovieMotionHumanPulses = {
  name: "nod",
  time: 0,
  duration: 6,
  amplitude: 1,
  pulses: [
    {
      angles: [{ bone: "head", x: 10 }],
      pattern: {
        type: "keys",
        keys: [{ value: 0 }, { share: 0.4, value: 1 }, { share: 1, value: 0 }],
      },
    },
  ],
};

test("keeps the displays that can be keyed and dates each refusal", () => {
  const whole: ReturnType<typeof admitAffectLayer> = admitAffectLayer({
    type: "affect",
    displays: [NOD],
  });
  assert.ok(whole.success);
  const layer: ReturnType<typeof admitAffectLayer> = admitAffectLayer({
    type: "affect",
    displays: [
      { ...NOD, time: 1, duration: -1 },
      { ...NOD, time: { of: "punchline" }, amplitude: NaN },
      { ...NOD, time: 2 },
    ],
  });
  assert.ok(!layer.success && layer.value !== null);
  assert.deepEqual(
    layer.errors.map(({ axis, location }: IAutoMovieMotionError) => [
      axis,
      location?.filmTime,
    ]),
    [
      ["duration", 1],
      ["amplitude", undefined],
    ],
  );
  assert.deepEqual(
    layer.value.displays.map(({ time }) => time),
    [2],
  );
  const none: ReturnType<typeof admitAffectLayer> = admitAffectLayer({
    type: "affect",
    displays: [{ ...NOD, duration: 0 }],
  });
  assert.ok(!none.success && none.value === null);
});
