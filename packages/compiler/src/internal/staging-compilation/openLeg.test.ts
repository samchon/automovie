import type { IAutoMovieStagedState } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDrive } from "../test/trial/createDrive";
import { timeStaging } from "../test/trial/timeStaging";
import { EMPTY_LAYER } from "./EMPTY_LAYER";
import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { ILeg } from "./ILeg";
import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import type { ITimed } from "./ITimed";
import { addressKey } from "./addressKey";
import { looseKey } from "./looseKey";
import { momentKeys } from "./momentKeys";
import { openLeg } from "./openLeg";

const [CART, CRATE, BOX] = [0, 1, 2] as const;
const DRIVES: number = 3;
const TIMED: ITimed = timeStaging(createDrive([]));
const HALF: number = TIMED.staging.statements[1]!.from;
const LEG: ILeg = {
  second: 2, by: momentKeys(TIMED.staging)[HALF]!, decided: [], passed: new Map(), curved: new Map(), locks: [],
};

/** Things that move by themselves together, from the first moment to the last one. */
const requestOf = (...bodies: readonly number[]): ILooseRequest => ({
  from: 0, to: 1, leaders: new Int32Array(0), readers: new Int32Array(0),
  members: bodies.map((body) => ({ part: { body, link: null, loose: null }, from: 0, to: 1 })),
});
const runOf = (end: number): ILooseRun => ({
  interval: { start: 0, end }, pieces: [], loose: [], loads: [], events: [], fits: "", parted: [], kept: [], end: [],
});

/** What moved together, run on to a second and once more only up to the begin of the leg. */
const courseOf = (end: number, ...bodies: readonly number[]): ILooseCourse => ({
  bodies: Int32Array.from(bodies), members: looseKey(TIMED.staging, requestOf(...bodies)), before: null, runs: [runOf(end)], stopped: [runOf(2)],
});

/** Nobody looks into the state here. It is only handed on. */
const STATE = {} as IAutoMovieStagedState;
const endedOf = (loose: readonly ILooseCourse[], rest: Partial<IEndedLeg> = {}): IEndedLeg => ({
  timed: TIMED, open: new Set(), touches: [], state: () => STATE,
  finished: {
    movement: { stated: [], led: [], taken: [], added: EMPTY_LAYER, corrections: [], raised: [], moved: [], masses: [], pieces: [], slips: [], runs: [], outside: EMPTY_OUTSIDE },
    loose, held: [], rounds: [], assumed: [], untested: [], told: [],
  },
  ...rest,
});
const open = (before: IEndedLeg | null, ...requests: readonly ILooseRequest[]): IBegunLeg | null =>
  openLeg({ before, timed: TIMED, requests, leg: LEG });
const begun = (before: IEndedLeg, ...requests: readonly ILooseRequest[]): readonly number[] =>
  [...open(before, ...requests)!.opened.bodies].sort((a, b) => a - b);

describe("Who begins anew when a leg begins", (): void => {
  test("everybody does at the begin of the staging, from no state", (): void => {
    const { opened, front } = open(null)!;
    assert.deepEqual([[...opened.bodies], opened.state, opened.moment, front], [[CART, CRATE, BOX], null, 0, null]);
  });

  test("nobody does while nothing differs, and the leg has its state and its moment", (): void => {
    const { opened } = open(endedOf([]))!;
    assert.deepEqual([opened.bodies.size, opened.moment], [0, HALF]);
    assert.equal(opened.state, STATE);
  });

  test("a movement that could not be written opens nothing", (): void => {
    assert.equal(open(endedOf([], { state: () => null })), null);
  });

  test("a body with work that was left out does", (): void => {
    assert.deepEqual(begun(endedOf([], { open: new Set(["box"]) })), [BOX]);
  });

  test("things that go on together keep their run", (): void => {
    const course: ILooseCourse = courseOf(4, CRATE, BOX);
    assert.deepEqual(begun(endedOf([course]), requestOf(BOX, CRATE)), []);
    assert.deepEqual(open(endedOf([course]), requestOf(CRATE, BOX))!.opened.loose[0]!.runs, course.runs);
  });

  test("when another one joins them all of them begin anew, from the run that ends there", (): void => {
    const before: IEndedLeg = endedOf([courseOf(4, CRATE)]);
    assert.deepEqual(begun(before, requestOf(CRATE, BOX)), [CRATE, BOX]);
    assert.deepEqual(open(before, requestOf(CRATE, BOX))!.opened.loose[0]!.runs.map(({ interval }) => interval.end), [2]);
  });

  test("one that comes to rest begins anew, and a run that was over by then concerns nobody", (): void => {
    assert.deepEqual(begun(endedOf([courseOf(4, CRATE)])), [CRATE]);
    assert.deepEqual(begun(endedOf([courseOf(1.5, CRATE)])), []);
  });

  test("a lock that changes at the second concerns what its statement moves", (): void => {
    // Any statement can stand for the lock here, because only what it moves is read.
    const lock: string = addressKey(TIMED.staging.statements[DRIVES]!.address);
    const at = (second: number): readonly number[] => {
      const leg: ILeg = { ...LEG, locks: [{ lock, second, holds: true, stays: false }] };
      return [...openLeg({ before: endedOf([]), timed: TIMED, requests: [], leg })!.opened.bodies];
    };
    assert.deepEqual([at(2), at(1)], [[CART], []]);
  });
});
