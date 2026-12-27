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
  // An event without a witnessed second is marked absent by the event
  // search. The provisional clock alone can still place it at zero.
  const seconds = plain.schedule.seconds.slice();
  for (const number of [before, far]) seconds[plain.staging.statements[number]!.from] = Infinity;
  let reads: number = 0;
  const context = {
    ...plain,
    schedule: { ...plain.schedule, get seconds() {
      ++reads;
      return seconds;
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
  assert.equal(reads, 1);
  assert.equal(full - reads, 1);
  let declarations = 0;
  const events = Array.from({ length: 8 }, (_, i) => ({
    get statement() { ++declarations; return i === 7 ? before : far; }, interval,
  }));
  const instants = prepareInstants(context, events);
  reads = 0;
  for (let i = 0; i < 3; ++i) assert.deepEqual(answerInstant({ context, instants }, before), cold);
  assert.equal(declarations, 8);
  assert.equal(reads, 3);
  const placed = seconds.slice();
  placed[plain.staging.statements[before]!.from] = 0;
  assert.deepEqual(answerInstant({
    context: { ...context, schedule: { ...plain.schedule, seconds: placed } }, missedEvents,
  }, before), [{
    interval: { start: 0, end: 0 }, part: null, worst: 0,
    outcome: { type: "met", remains: { value: 0, unit: "s" }, by: "proof" },
  }]);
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

test("a report reads duration owners once and keeps the order of missed wishes", () => {
  const played = playStated({ end: 2, bodies: [], statements: [] });
  const plain = createContext(played, null);
  const start = played.numberOf("start"), last = played.numberOf("last");
  const a = plain.staging.statements[start]!, b = plain.staging.statements[last]!;
  for (const count of [1, 8]) {
    let reads = 0;
    const durations = Array.from({ length: count + 2 }, (_, i) => ({
      from: a.from, to: b.from, least: 0, most: 2, prefers: 1, limit: null,
      get statement() { ++reads; return i === 0 || i > count ? b.address : a.address; },
    }));
    const missed = [{ duration: count + 1, by: 1 }, { duration: 1, by: 0.5 }, { duration: 0, by: -1 }];
    const context = {
      ...plain, staging: { ...plain.staging, durations }, schedule: { ...plain.schedule, missed },
    };
    const instants = prepareInstants(context, []);
    assert.equal(reads, count + 2);
    for (let i = 0; i < 3; ++i) {
      const answers = answerInstant({ context, instants }, last);
      assert.deepEqual(answers.map(({ outcome }) => outcome), [
        { type: "met", remains: { value: 0, unit: "s" }, by: "proof" },
        { type: "nearest", remains: { value: 1, unit: "s" }, against: [] },
        { type: "nearest", remains: { value: -1, unit: "s" }, against: [] },
      ]);
      assert.equal(instants(start).durations.length, count);
      assert.equal(instants(start).misses[0], missed[1]);
    }
    assert.equal(reads, count + 2);
  }
});
