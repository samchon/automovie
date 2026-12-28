import type { IAutoMovieResolvedFrameFixed, IAutoMovieStagedCurve, IAutoMovieStagedState } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createDrive } from "../test/trial/createDrive";
import { timeStaging } from "../test/trial/timeStaging";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import { openLeg } from "./openLeg";

const [CART, CRATE, BOX] = [0, 1, 2] as const;
const DRIVES: number = 3;
const TIMED: AutoMovieKinematicsStepPlaying.ITimed = timeStaging(createDrive([]));
const HALF: number = TIMED.staging.statements[1]!.from;
const LEG: AutoMovieKinematicsStepPlaying.ILeg = {
  second: 2, by: AutoMovieKinematicsStagingNaming.nameMoments(TIMED.staging)[HALF]!, decided: [], passed: new Map(), curved: new Map(), locks: [],
};

/** Things that move by themselves together, from the first moment to the last one. */
const requestOf = (...bodies: readonly number[]): AutoMovieKinematicsLooseStopping.ILooseRequest => ({
  from: 0, to: 1, leaders: new Int32Array(0), readers: new Int32Array(0),
  members: bodies.map((body) => ({ part: { body, link: null, loose: null }, from: 0, to: 1 })),
});
const runOf = (end: number): AutoMovieKinematicsLooseStopping.ILooseRun => ({
  interval: { start: 0, end }, pieces: [], loose: [], loads: [], events: [], fits: "", parted: [], kept: [], end: [],
});

/** What moved together, run on to a second and once more only up to the begin of the leg. */
const courseOf = (end: number, ...bodies: readonly number[]): AutoMovieKinematicsLooseStopping.ILooseCourse => ({
  bodies: Int32Array.from(bodies), leaders: new Int32Array(0), members:AutoMovieKinematicsStagingNaming.nameLoose(TIMED.staging, requestOf(...bodies)), before: null, runs: [runOf(end)], stopped: [runOf(2)],
});

/** Nobody looks into the state here. It is only handed on. */
const STATE = {} as IAutoMovieStagedState;
const endedOf = (loose: readonly AutoMovieKinematicsLooseStopping.ILooseCourse[], rest: Partial<IEndedLeg> = {}): IEndedLeg => ({
  timed: TIMED, open: new Set(), touches: [], state: STATE,
  finished: {
    movement: { stated: [], led: [], taken: [], added: AutoMovieKinematicsMovementJoining.EMPTY_LAYER, corrections: [], raised: [], moved: [], masses: [], pieces: [], slips: [], runs: [], outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE },
    loose, held: [], rounds: [], assumed: [], untested: [], violations: [], told: [],
  },
  ...rest,
});
const open = (before: IEndedLeg | null, ...requests: readonly AutoMovieKinematicsLooseStopping.ILooseRequest[]): IBegunLeg =>
  openLeg({ before, timed: TIMED, requests, leg: LEG });
const begun = (before: IEndedLeg, ...requests: readonly AutoMovieKinematicsLooseStopping.ILooseRequest[]): readonly number[] =>
  [...open(before, ...requests).opened.bodies].sort((a, b) => a - b);

describe("Who begins anew when a leg begins", (): void => {
  test("everybody does at the begin of the staging, from no state", (): void => {
    const { opened, front } = open(null);
    assert.deepEqual([[...opened.bodies], opened.state, opened.moment, front], [[CART, CRATE, BOX], null, 0, null]);
  });

  test("nobody does while nothing differs, and the leg has its state and its moment", (): void => {
    const { opened } = open(endedOf([]));
    assert.deepEqual([opened.bodies.size, opened.moment], [0, HALF]);
    assert.equal(opened.state, STATE);
  });

  test("a body with work that was left out does", (): void => {
    assert.deepEqual(begun(endedOf([], { open: new Set(["box"]) })), [BOX]);
  });

  test("things that go on together keep their run", (): void => {
    const course: AutoMovieKinematicsLooseStopping.ILooseCourse = courseOf(4, CRATE, BOX);
    assert.deepEqual(begun(endedOf([course]), requestOf(BOX, CRATE)), []);
    assert.deepEqual(open(endedOf([course]), requestOf(CRATE, BOX)).opened.loose[0]!.runs, course.runs);
  });

  test("when another one joins them all of them begin anew, from the run that ends there", (): void => {
    const before: IEndedLeg = endedOf([courseOf(4, CRATE)]);
    assert.deepEqual(begun(before, requestOf(CRATE, BOX)), [CRATE, BOX]);
    assert.deepEqual(open(before, requestOf(CRATE, BOX)).opened.loose[0]!.runs.map(({ interval }) => interval.end), [2]);
  });

  test("one that comes to rest begins anew, and a run that was over by then concerns nobody", (): void => {
    assert.deepEqual(begun(endedOf([courseOf(4, CRATE)])), [CRATE]);
    assert.deepEqual(begun(endedOf([courseOf(1.5, CRATE)])), []);
  });

  test("one that things could meet keeps its way, and they begin anew with it when that changes", (): void => {
    const course: AutoMovieKinematicsLooseStopping.ILooseCourse = { ...courseOf(4, CRATE), leaders: Int32Array.of(BOX) };
    const of = (began: string, loads: AutoMovieKinematicsLooseStopping.ILooseRun["loads"] = []): readonly number[] => {
      const timed: AutoMovieKinematicsStepPlaying.ITimed = {
        ...TIMED, staging: { ...TIMED.staging, bodies: TIMED.staging.bodies.map((one) => ({ ...one, fixed: false })) },
      };
      const before: IEndedLeg = { ...endedOf([{ ...course, runs: [{ ...runOf(4), loads }] }], { open: new Set([began]) }), timed };
      return [...openLeg({ before, timed, requests: [requestOf(CRATE)], leg: LEG }).opened.bodies].sort((a, b) => a - b);
    };
    assert.deepEqual([of("crate"), of("box")], [[CRATE], [CRATE, BOX]]);
    // One that they push has counted the push, so it begins anew with them.
    const force: IAutoMovieStagedCurve = { kind: "place", width: 3, times: Float64Array.of(0, 4), coefficients: new Float64Array(12) };
    assert.deepEqual(of("crate", [{ statement: -1, body: BOX, link: 0, force, moment: force, impulses: [] }]), [CRATE, BOX]);
  });

  test("a lock that changes at the second concerns what its statement moves", (): void => {
    // Any statement can stand for the lock here, because only what it moves is read.
    const lock: string = AutoMovieKinematicsStagingNaming.nameAddress(TIMED.staging.statements[DRIVES]!.address);
    const at = (second: number): readonly number[] => {
      const leg: AutoMovieKinematicsStepPlaying.ILeg = { ...LEG, locks: [{ lock, second, holds: true, stays: false }] };
      return [...openLeg({ before: endedOf([]), timed: TIMED, requests: [], leg }).opened.bodies];
    };
    assert.deepEqual([at(2), at(1)], [[CART], []]);
  });

  test("two that strike each other at the second do", (): void => {
    const on = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });
    const at = (second: number, relation: number, fixed: boolean): readonly number[] => {
      const timed: AutoMovieKinematicsStepPlaying.ITimed = {
        ...TIMED, staging: { ...TIMED.staging, bodies: TIMED.staging.bodies.map((one) => ({ ...one, fixed })) },
        touches: [{ meeting: DRIVES, relation, second, a: on(CRATE), b: on(BOX) }],
      };
      return [...openLeg({ before: endedOf([]), timed, requests: [], leg: LEG }).opened.bodies];
    };
    // What a relation holds together from then on begins anew by its statement, and a fixed thing without a joint takes nothing up.
    assert.deepEqual([at(2, -1, false), at(1, -1, false), at(2, DRIVES, false), at(2, -1, true)], [[CRATE, BOX], [], [], []]);
  });
});
