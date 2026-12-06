import { checkHumanVoiceStrum } from "./checkHumanVoiceStrum";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

test("passes the last crossing on with the envelope that encloses the crossings", () => {
  const envelope = { index: 0, start: 1, end: 3 };
  assert.deepEqual(checkHumanVoiceStrum(envelope, 1.5, 2.5, undefined), { crossing: 2.5, envelope });
  assert.deepEqual(checkHumanVoiceStrum(undefined, 1.5, 2.5, undefined), { crossing: 2.5, envelope: undefined });
});

test("refuses an envelope that does not strictly enclose its crossings", () => {
  assert.throws(() => checkHumanVoiceStrum({ index: 2, start: 1.5, end: 3 }, 1.5, 2.5, undefined), refusal("strums[2]"));
  assert.throws(() => checkHumanVoiceStrum({ index: 2, start: 1, end: 2.5 }, 1.5, 2.5, undefined), refusal("strums[2]"));
});

test("needs time between an authored strum and its neighbour", () => {
  const previous = { crossing: 2.5, envelope: { index: 0, start: 1, end: 3 } };
  assert.throws(() => checkHumanVoiceStrum({ index: 1, start: 3, end: 5 }, 3.5, 4, previous), refusal("strums[1]"));
  assert.deepEqual(checkHumanVoiceStrum({ index: 1, start: 3.1, end: 5 }, 3.5, 4, previous).crossing, 4);
  // A default strum after an authored one starts at its first crossing.
  assert.throws(() => checkHumanVoiceStrum(undefined, 3, 4, previous), refusal("strums[0]"));
});

test("leaves two default strums to the crossings themselves", () => {
  const previous = { crossing: 2.5, envelope: undefined };
  assert.deepEqual(checkHumanVoiceStrum(undefined, 2.5, 3, previous), { crossing: 3, envelope: undefined });
});
