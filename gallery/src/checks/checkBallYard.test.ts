import type { IAutoMovieMotionHumanBallPlayHold, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkPossession, checkTransfers } from "./checkBallYard";

const holds: IAutoMovieMotionHumanBallPlayHold[] = [
  { kind: "hold", subject: "th", hands: ["right"], start: 0, end: 1, caught: false },
  { kind: "hold", subject: "ca", hands: ["left", "right"], start: 1.5, end: 2, caught: true },
  { kind: "hold", subject: "ki", hands: ["left", "right"], start: 2.6, end: Infinity, caught: true },
];
const flights = [
  { subject: "th", launch: 1, capturedAt: 1.5 },
  { subject: "ca", launch: 2, capturedAt: 2.6 },
];

function point(x: number): IAutoMovieVector3 {
  return { x, y: 1, z: 0 };
}

test("a fast continuous pass survives the event check but a jump on either side fails", () => {
  checkTransfers(holds, flights, 3, (t) => point(8 * t));
  for (const changed of [(t: number) => t >= 1, (t: number) => t > 2.6])
    assert.throws(() => checkTransfers(holds, flights, 3, (t) =>
      point(8 * t + (changed(t) ? 0.02 : 0))), /jumps/);
});

test("a catch belongs to the named receiver at the authored intercept", () => {
  assert.throws(() => checkTransfers([holds[0]!, holds[2]!, holds[1]!], flights, 3, point), /custody/);
  assert.throws(() => checkTransfers(holds, [flights[0]!, { ...flights[1]!, capturedAt: 2.5 }], 3, point),
    /interception time/);
});

test("both palms stay on the ball through cues between frames and the final carry", () => {
  const left = { gap: 0, local: point(-0.1) };
  const right = { gap: 0, local: point(0.1) };
  const carry = holds[2]!;
  checkPossession(carry, 3, [], () => ({ left, right }));
  assert.throws(() => checkPossession(carry, 3, [2.61], (t) =>
    ({ left, right: t === 2.61 ? { ...right, gap: 0.01 } : right })), /right hand.*misses/);
  assert.throws(() => checkPossession(carry, 3, [], (t) =>
    ({ left: t === 3 ? { ...left, local: point(-0.09) } : left, right })), /left hand.*slips/);
  assert.throws(() => checkPossession(carry, 3, [], (t) =>
    ({ left, right: t === 2.75 ? { ...right, gap: -0.003 } : right })), /penetrates/);
});
