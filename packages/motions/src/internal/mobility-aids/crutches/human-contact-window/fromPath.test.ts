import type { IAutoMovieMotionHumanContactWindow, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import type { Foot } from "./Foot";
import type { IPath } from "./IPath";
import type { Toes } from "./Toes";
import { fromPath } from "./fromPath";

/** Shares and metres from under 16 binary64 operations on magnitudes up to 2. */
const ROUNDING: number = 64 * Number.EPSILON * 2;

const grip: IAutoMovieMotionHumanContactWindow = {
  part: "rightHand",
  kind: "grip",
  start: 0.25,
  end: 0.75,
  support: { kind: "prop", subject: "rail" },
};
const pivot: IAutoMovieMotionHumanContactWindow = {
  part: "leftFoot",
  kind: "pivot",
  start: 0.25,
  end: 0.5,
  support: { kind: "prop", subject: "step" },
  socket: "heel",
};

/** A quarter-second path whose left toe drifts along +X at the given speed, counting its reads. */
function drifting(speed: number): { path: IPath; reads: () => number } {
  let reads: number = 0;
  return {
    reads: (): number => reads,
    path: {
      windows: [grip, pivot],
      end: 0.25,
      toes: (seconds: number): Toes => {
        ++reads;
        return { leftFoot: { x: 1 + speed * seconds, y: 0, z: 0 }, rightFoot: { x: 0, y: 0, z: 1 } };
      },
      floor: (part: Foot): number => (part === "leftFoot" ? 0.0625 : 0),
    },
  };
}

/** Assert two numbers or vectors within the rounding bound. */
function near(actual: number | IAutoMovieVector3, expected: number | IAutoMovieVector3): void {
  if (typeof actual === "number" || typeof expected === "number")
    return assert.ok(Math.abs((actual as number) - (expected as number)) <= ROUNDING);
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= ROUNDING,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("keeps a non-bearing window and times a foot's declared contact by its toe's still run", () => {
  // 0.149 m/s is under the 0.15 m/s contact threshold.
  const { path, reads } = drifting(0.149);
  const { windows, offsets } = fromPath(path);
  assert.equal(windows.length, 2);
  assert.equal(windows[0], grip);
  const { start, end, ...contact } = windows[1]!;
  assert.deepEqual(contact, { part: "leftFoot", kind: "pivot", support: { kind: "prop", subject: "step" }, socket: "heel" });
  near(start, 0);
  near(end, 1);
  // One read of both toes per 1/60 s sample, 0 to 0.25 s inclusive.
  assert.equal(reads(), 16);
  assert.equal(offsets.leftFoot.length, 16);
  offsets.leftFoot.forEach((offset: IAutoMovieVector3, i: number): void =>
    near(offset, { x: (-0.149 * i) / 60, y: 0.0625, z: 0 }),
  );
  for (const offset of offsets.rightFoot) near(offset, { x: 0, y: 0, z: 0 });
});

test("bears a foot whose toe moves at the threshold or faster on nothing", () => {
  const { path } = drifting(0.151);
  assert.deepEqual(fromPath(path).windows, [grip]);
});

test("admits the four samples the velocity extrapolation needs and refuses fewer before reading a toe", () => {
  const still = (): Toes => ({ leftFoot: { x: 1, y: 0, z: 0 }, rightFoot: { x: 0, y: 0, z: 0 } });
  const shortest = fromPath({ end: 0.05, windows: [{ ...pivot, start: 0, end: 1 }], toes: still });
  assert.equal(shortest.windows.length, 1);
  near(shortest.windows[0]!.start, 0);
  near(shortest.windows[0]!.end, 1);
  const { path, reads } = drifting(0);
  assert.throws((): unknown => fromPath({ ...path, end: 1 / 30 }), /fewer than the four samples/);
  assert.equal(reads(), 0);
});
