import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSwimClock } from "./prepareSwimClock";

const props = {
  start: "start", end: "end", stroke: "treadWater", cycles: 2, water: 1,
  rhythm: {
    period: 1.5,
    joints: [{ bone: "leftUpperLeg", flexion: { mean: 10, waves: [{ beats: 1, phase: 0, amplitude: 20 }] } }],
  },
} as const;

test("a declared rhythm sets the cycle and follows the final phase lengths", () => {
  const part = { type: "swim", props } as const;
  const result = prepareSwimClock(part, 2);
  assert.ok(result.success);
  assert.equal(result.value.seconds, 3);
  assert.equal(result.value.anchors.stroke2, 1.5);
  const placed = result.value.place({ seconds: 2, spans: [0.75, 1.25], instants: [], events: [] });
  assert.equal(placed.anchors.stroke2, 0.75);
  assert.equal(placed.anchors.relax, 2);
  assert.ok(!prepareSwimClock(part, 1).success);
  const half = [{ bone: "leftUpperLeg", flexion: { mean: 0, waves: [{ beats: 0.5, phase: 0, amplitude: 1 }] } }] as const;
  for (const change of [{ cycles: 1.5 }, { turn: 1 }, { rhythm: { ...props.rhythm, period: 0 } },
    { rhythm: { ...props.rhythm, joints: [] } }, { rhythm: { ...props.rhythm, joints: half } }])
    assert.ok(!prepareSwimClock({ type: "swim", props: { ...props, ...change } }, 2).success);
});

test("treading water without a declared rhythm is refused at that field", () => {
  const refused = prepareSwimClock({ type: "swim", props: { ...props, rhythm: undefined } }, 2);
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ segments }) => segments), [["props", "rhythm"]]);
  assert.match(refused.errors[0]!.reason, /Declare its period and joints/);
});
