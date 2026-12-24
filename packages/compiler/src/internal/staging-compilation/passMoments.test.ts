import type { IAutoMovieInstantReference, IAutoMovieResolvedDuration, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { carryState } from "./carryState";
import { durationKeys } from "./durationKeys";
import { momentKeys } from "./momentKeys";
import { passMoments } from "./passMoments";
import { passedTimes } from "./passedTimes";

/** The box goes to places, each at its own moment. */
const goes = (...at: readonly (readonly [string, IAutoMovieInstantReference])[]) =>
  timeStaging(createDrive(at.map(([id, moment]) => goalOnPlace(id, moment, onBody("box"), { x: 1, y: 0, z: 1 }))));

const shared: IAutoMovieInstantReference = { type: "between", from: atMoment("half"), to: atMoment("end"), share: 0.5 };
const numberOf = ({ statements }: IAutoMovieResolvedStaging, id: string): number => statements.find(({ address }) => address.path[0] === id)!.from;

describe("The names of moments and durations", (): void => {
  const few = goes(["last", atMoment("half", 0.5)], ["shared", shared]).staging;
  const more = goes(["first", atMoment("half", 0.25)], ["last", atMoment("half", 0.5)], ["shared", shared]).staging;

  test("each has one of its own, also at an offset and at a share", (): void => {
    for (const staging of [few, more]) {
      const keys = momentKeys(staging);
      assert.equal(new Set(keys).size, staging.moments.length);
      assert.equal(new Set(durationKeys(staging, keys)).size, staging.durations.length);
    }
  });

  test("another reading has the same name for the same moment", (): void => {
    assert.notEqual(numberOf(few, "last"), numberOf(more, "last"));
    for (const id of ["last", "shared"]) assert.equal(momentKeys(few)[numberOf(few, id)], momentKeys(more)[numberOf(more, id)]);
  });
});

describe("What has passed when a leg ends", (): void => {
  const { staging, schedule: { seconds } } = goes(["last", atMoment("half", 0.5)]);
  const keys = momentKeys(staging);
  const nothing = { passed: new Map<string, number>(), curved: new Map<string, number>() };

  test("every moment up to the end of the leg has, and the end of the staging never", (): void => {
    const { passed } = passMoments({ staging, seconds, curved: [], decision: { second: 2, moments: [], locks: [] }, leg: nothing });
    const last: number = numberOf(staging, "last");
    assert.deepEqual([passed.get(keys[0]!), passed.has(keys[last]!), passed.has(keys[1]!)], [0, false, false]);
    assert.ok(!passMoments({ staging, seconds, curved: [], decision: { second: 9, moments: [], locks: [] }, leg: nothing }).passed.has(keys[1]!));
  });

  test("what is decided stands at the end, and what had passed stays to the last bit", (): void => {
    const last: number = numberOf(staging, "last");
    const leg = { passed: new Map([[keys[0]!, 1e-9]]), curved: new Map<string, number>() };
    const { passed } = passMoments({ staging, seconds, curved: [], decision: { second: 1.75, moments: [{ type: "event", moment: last }], locks: [] }, leg });
    assert.deepEqual([passed.get(keys[0]!), passed.get(keys[last]!)], [1e-9, 1.75]);
  });

  test("it comes back in the numbers of another reading", (): void => {
    const next = goes(["first", atMoment("half", 0.25)], ["last", atMoment("half", 0.5)]).staging;
    const { passed, curved } = passMoments({ staging, seconds, curved: [], decision: { second: 2.5, moments: [], locks: [] }, leg: nothing });
    const { past } = passedTimes(next, { by: "event", second: 2.5, passed, curved });
    assert.ok(past);
    assert.equal(past.seconds[numberOf(next, "last")], 2.5);
    assert.ok(Number.isNaN(past.seconds[numberOf(next, "first")]!));
    assert.equal(passedTimes(next, { by: null, second: 0, passed, curved }).past, null);
  });
});

describe("Bounds that earlier rounds have found", (): void => {
  const from = goes(["last", atMoment("half", 0.5)]).staging;
  const to = goes(["first", atMoment("half", 0.25)], ["last", atMoment("half", 0.5)]).staging;
  const statement: number = from.statements.length - 1;
  const last: number = numberOf(from, "last");
  const bound: IAutoMovieResolvedDuration = { from: 0, to: last, least: 0.4, most: Infinity, prefers: null, statement: null, limit: null };
  const state = { durations: [{ bound, statement }], limits: new Map([[`2/${last}`, [{ bound, statement: -1 }]]]), wanted: [], counts: new Map([["seconds/2/0", 2]]) };

  test("they speak of the same moments and statements in a new reading, and the rounds count anew", (): void => {
    const next = carryState({ from, to, state, passed: new Set<string>(), begin: 0 });
    const moment: number = numberOf(to, "last");
    assert.deepEqual(next.durations, [{ bound: { ...bound, to: moment }, statement: statement + 1 }]);
    assert.deepEqual([...next.limits.keys()], [`2/${moment}`]);
    assert.equal(next.counts.size, 0);
  });

  test("one whose moments have both passed goes, and a step goes on from the begin of the leg", (): void => {
    const keys = momentKeys(from);
    const whole = carryState({ from, to, state, passed: new Set([keys[0]!, keys[last]!]), begin: 3 });
    assert.deepEqual([whole.durations.length, whole.limits.size], [0, 0]);
    const half = carryState({ from, to, state, passed: new Set([keys[last]!]), begin: 3 });
    assert.deepEqual([...half.limits.keys()], ["2/3"]);
  });

  test("one whose moment is gone goes too", (): void => {
    const less = goes().staging;
    assert.deepEqual(carryState({ from, to: less, state, passed: new Set<string>(), begin: 0 }).durations, []);
  });
});
