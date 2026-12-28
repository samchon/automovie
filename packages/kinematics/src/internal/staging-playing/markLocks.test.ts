import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { createDrive } from "../test/trial/createDrive";
import { timeStaging } from "../test/trial/timeStaging";
import { markLocks } from "./markLocks";

const { staging }: AutoMovieKinematicsStepPlaying.ITimed = timeStaging(createDrive([]));
const names: readonly string[] = AutoMovieKinematicsStagingNaming.nameMoments(staging);

const legAt = (second: number, rest: Partial<AutoMovieKinematicsStepPlaying.ILeg> = {}): AutoMovieKinematicsStepPlaying.ILeg =>
  ({ second, by: null, decided: [], passed: new Map([[names[0]!, 0]]), curved: new Map(), locks: [], ...rest });

test("the first leg begins with the staging and gets no moment", (): void => {
  const leg = legAt(-Infinity);
  assert.deepEqual(markLocks(staging, leg), { staging, leg });
});

test.each([1.234, 117e-6])("a leg that a touch on the way has ended at %d s begins there and not with the staging", (second): void => {
  const { staging: marked, leg } = markLocks(staging, legAt(second, { meets: [second] }));
  assert.equal(marked.moments.length, staging.moments.length + 1);
  assert.equal(AutoMovieKinematicsStagingNaming.nameMoments(marked).at(-1), leg.by);
  assert.equal(leg.passed.get(leg.by!), second);
  const meets = [second, 2];
  const next = markLocks(staging, { ...leg, second: 2, by: null, meets });
  assert.notEqual(next.leg.by, leg.by);
  assert.equal(next.leg.passed.get(leg.by!), second);
  assert.equal(next.leg.passed.get(next.leg.by!), 2);
  const later = markLocks(staging, { ...next.leg, second: 3, by: names[1]! });
  assert.equal(later.leg.by, names[1]);
  assert.deepEqual(AutoMovieKinematicsStagingNaming.nameMoments(later.staging).slice(-2), [leg.by, next.leg.by]);
  assert.deepEqual(later.staging.durations.slice(-2).map(({ from, least, most }) => [from, least, most]),
    meets.map((at) => [0, at, at]));
});

test("a leg that a moment or a change of a lock has ended begins at that", (): void => {
  assert.equal(markLocks(staging, legAt(1, { by: names[0]! })).staging, staging);
  const lock: string = AutoMovieKinematicsStagingNaming.nameAddress(staging.statements[0]!.address);
  const { staging: marked, leg } = markLocks(staging, legAt(1, { locks: [{ lock, second: 1, holds: true, stays: false }] }));
  assert.equal(marked.moments.length, staging.moments.length + 1);
  assert.ok(leg.by!.includes(JSON.stringify(lock).slice(1, -1)), leg.by!);
});
