import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionMovementHitch,
  IAutoMovieMotionMovementLine,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLine } from "./prepareLine";

function world(x: number): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: { position: { x, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

const line: IAutoMovieMotionMovementLine = {
  type: "line", id: "cord", radius: 0.01, through: [world(0), world(1), world(0.5)], length: 2,
};

test("the tail spends only the length left by all directed runs", () => {
  const cord = prepareLine(line);
  assert.ok(cord);
  const points = cord.points(1)!;
  assert.deepEqual(points.at(-1), { x: 0.5, y: 0.5, z: 0 });
  points[0]!.x = 100;
  assert.equal(cord.points(0)![0]!.x, 0);
  assert.equal(cord.points(NaN), null);
  assert.equal(prepareLine({ ...line, length: 1.49 }), null);
  assert.equal(prepareLine({ ...line, length: 1.5 })!.points(0)!.length, 3);
});

const passes: readonly IAutoMovieMotionMovementHitch.IPass[] = [
  { carry: "end", past: "anchor", way: "through", start: 1, end: 2 },
  { carry: "end", past: "strands", way: "across", start: 2, end: 3 },
  { carry: "end", past: "strands", way: "behind", start: 3, end: 4 },
  { carry: "bight", past: "loop", way: "through", start: 4, end: 5 },
  { carry: "end", past: "bight", way: "through", start: 5, end: 6 },
];
const tie: IAutoMovieMotionMovementHitch = {
  type: "hitch", id: "lead", from: world(0), to: world(0), radius: 0.008, length: 4, between: 0.7,
  passes,
  release: { start: 7, end: 9 },
};

test("lock, draw out and release conserve the lead through every pass", () => {
  for (const to of [world(0), world(0.5)]) {
    const lead = prepareLine({ ...tie, to });
    assert.ok(lead);
    assert.deepEqual(lead.points(9), lead.points(0));
    assert.ok(lead.points(6)![1]!.y < 1);
    assert.ok(lead.points(6)!.length > lead.points(5)!.length);
    for (const time of [8, 1.5, 2, 3.5, 5, 6.5, 9]) {
      const points: readonly IAutoMovieVector3[] = lead.points(time)!;
      let length: number = 0;
      for (let i: number = 1; i < points.length; ++i) {
        const a = points[i - 1]!;
        const b = points[i]!;
        length += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      }
      // Roundoff of the chord lengths and their sum, in metres.
      assert.ok(Math.abs(length - 4) < 1e-13);
    }
  }
  assert.equal(prepareLine({ ...tie, to: world(1) }), null);
  assert.equal(prepareLine({ ...tie, release: { start: 4, end: 8 } }), null);
  assert.equal(prepareLine({ ...tie, passes: passes.slice(1) }), null);
});

test("passes at one pace tie the lead at the seconds they add up to", () => {
  const crossings = passes.map(({ carry, past, way }) => ({ carry, past, way }));
  const timed = prepareLine(tie);
  const paced = prepareLine({ ...tie, passes: { start: 1, pass: 1, crossings } });
  assert.ok(timed && paced);
  for (const time of [0, 1.5, 3, 4.25, 6, 8, 9]) assert.deepEqual(paced.points(time), timed.points(time));
  assert.equal(prepareLine({ ...tie, passes: { start: 1, pass: 0, crossings } }), null);
  // Five passes of 1.5 s end at 8.5 s, after the release begins.
  assert.equal(prepareLine({ ...tie, passes: { start: 1, pass: 1.5, crossings } }), null);
});
