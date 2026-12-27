import assert from "node:assert/strict";
import { test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { playStated } from "../test/playStated";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { answerInstant } from "./answerInstant";
import { prepareInstants } from "./prepareInstants";

test("a wait already judged on the schedule needs no second reading of its leaves", (): void => {
  const played = playStated({
    end: 2,
    bodies: [{
      id: "cart", place: [[1, 1], 0, 0],
      rig: createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
    }],
    statements: [
      { type: "instant", id: "before", at: { type: "event", that: { type: "not", of: { type: "after", moment: atMoment("start") } } } },
      { type: "instant", id: "far", at: { type: "event", that: {
        type: "within", within: { least: 5 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart") },
      } } },
    ],
  });
  const before = played.numberOf("before");
  const far = played.numberOf("far");
  const plain = createContext(played, null);
  let reads: number = 0;
  const context = {
    ...plain,
    schedule: { ...plain.schedule, get seconds() {
      ++reads;
      return plain.schedule.seconds;
    } },
  };
  const interval = played.motion.interval;
  const missedEvents = [before, far].map((statement) => ({ statement, interval }));
  const cold = answerInstant({ context }, before);
  assert.deepEqual(cold, [{
    interval, part: null, worst: 0,
    outcome: { type: "nearest", remains: { value: 2, unit: "s" }, against: [] },
  }]);
  const full = reads;
  assert.equal(full, 2);
  reads = 0;
  assert.deepEqual(answerInstant({ context, missedEvents }, before), cold);
  assert.equal(reads, full - 1);
  assert.equal(reads, 1);
  let declarations = 0;
  const events = Array.from({ length: 8 }, (_, i) => ({
    get statement() { ++declarations; return i === 7 ? before : far; }, interval,
  }));
  const instants = prepareInstants(context, events);
  reads = 0;
  for (let i = 0; i < 3; ++i) assert.deepEqual(answerInstant({ context, instants }, before), cold);
  assert.equal(declarations, 8);
  assert.equal(reads, 3);
  reads = 0;
  assert.deepEqual(answerInstant({ context, missedEvents: [{ statement: far, interval }] }, before), cold);
  assert.equal(reads, full);
  reads = 0;
  assert.deepEqual(answerInstant({ context, missedEvents: [{ statement: before, interval: { start: 0, end: 1 } }] }, before), cold);
  assert.equal(reads, full);
  // At 1 m/s the cart ends 2 m short. The first miss of 4 m would be the wrong answer.
  assert.deepEqual(answerInstant({ context, missedEvents }, far), [{
    interval, part: null, worst: 2,
    outcome: { type: "nearest", remains: { value: 2, unit: "m" }, against: [] },
  }]);
});
