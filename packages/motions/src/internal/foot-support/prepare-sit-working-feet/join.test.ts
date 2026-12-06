import type { IAutoMovieMotionHumanActionPlan, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { join } from "./join";

const posture = (yaw: number) => ({ root: { x: 0, y: 1, z: 0 }, yaw, pitch: 0, roll: 0, joints: {}, limbs: {} }) as IAutoMovieMotionHumanPosture;
const prefix = {
  end: 1,
  events: [{ name: "ready", time: 0.5 }],
  contacts: [{ part: "leftFoot", kind: "plant", support: { kind: "ground" }, start: 0, end: 1 }],
  posture: (t: number) => posture(t),
} as unknown as IAutoMovieMotionHumanActionPlan;
const lowering = {
  end: 3,
  events: [{ name: "seated", time: 2 }],
  contacts: [{ part: "seat", kind: "bear", support: { kind: "ground" }, start: 0.5, end: 1 }],
  still: { start: 2, end: 3 },
  posture: (t: number) => posture(100 + t),
} as unknown as IAutoMovieMotionHumanActionPlan;
const joined = join(prefix, lowering);

test("runs the prefix, then the lowering shifted by the prefix's end", () => {
  assert.equal(joined.end, 4);
  assert.deepEqual(joined.events, [
    { name: "ready", time: 0.5 },
    { name: "seated", time: 3 },
  ]);
  assert.deepEqual(joined.still, { start: 3, end: 4 });
  assert.equal(joined.posture(0.5, undefined as never, undefined as never).yaw, 0.5);
  assert.equal(joined.posture(2, undefined as never, undefined as never).yaw, 101);
});

test("restates both plans' contact shares on the joined clock", () => {
  assert.deepEqual(
    joined.contacts.map((c) => [c.start, c.end]),
    [
      [0, 0.25],
      [(1 + 0.5 * 3) / 4, 1],
    ],
  );
});
