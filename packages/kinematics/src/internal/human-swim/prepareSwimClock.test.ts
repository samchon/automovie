import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSwimClock } from "./prepareSwimClock";

const props = {
  start: "start", end: "end", stroke: "treadWater", cycles: 2, water: 1,
  rhythm: {
    rate: Math.PI, stature: 2,
    sweep: { beats: 1, phase: 0, bias: 0, amplitude: 1 },
    alternate: { beats: 2, phase: 0, amplitude: 0.1 },
    kick: { beats: 2, phase: 0, excursion: 0.1 },
  },
} as const;

test("the declared oscillator scales by stature and follows the final phase lengths", () => {
  const part = { type: "swim", props } as const;
  const result = prepareSwimClock(part, 1.5, 2);
  assert.ok(result.success);
  assert.equal(result.value.seconds, 3);
  assert.equal(result.value.anchors.stroke2, 1.5);
  const placed = result.value.place({ seconds: 2, spans: [0.75, 1.25], instants: [], events: [] });
  assert.equal(placed.anchors.stroke2, 0.75);
  assert.equal(placed.anchors.relax, 2);
  assert.ok(!prepareSwimClock(part, undefined, 2).success);
  assert.ok(!prepareSwimClock(part, 1.5, 1).success);
  for (const change of [{ cycles: 1.5 }, { turn: 1 },
    { rhythm: { ...props.rhythm, rate: 0 } }, { rhythm: { ...props.rhythm, kick: { ...props.rhythm.kick, beats: 0.5 } } }])
    assert.ok(!prepareSwimClock({ type: "swim", props: { ...props, ...change } }, 1.5, 2).success);
});

test("treading water needs no declared oscillator and takes longer in a taller body", () => {
  function tread(stature: number | undefined) {
    return prepareSwimClock({ type: "swim", props: { ...props, rhythm: undefined } }, stature, 2);
  }
  // The reference body, 20/9 m tall, turns by 0.8 radians a second.
  const reference = tread(20 / 9), half = tread(10 / 9);
  assert.ok(reference.success && half.success);
  assert.ok(Math.abs(reference.value.anchors.stroke2! - 2.5 * Math.PI) < 1e-12);
  assert.ok(Math.abs(half.value.seconds - reference.value.seconds / 2) < 1e-12);
  assert.ok(!tread(undefined).success);
});
