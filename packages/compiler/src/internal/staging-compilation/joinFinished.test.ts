import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IFinished } from "./IFinished";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import type { ITimed } from "./ITimed";
import { EMPTY_LAYER } from "./EMPTY_LAYER";
import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import { continueRuns } from "./continueRuns";
import { cutFinished } from "./cutFinished";
import { finishedSeconds } from "./finishedSeconds";
import { joinFinished } from "./joinFinished";
import { layRuns } from "./layRuns";
import { looseKey } from "./looseKey";
import { numbersBetween } from "./numbersBetween";
import { placeTold } from "./placeTold";
import { renumberFinished } from "./renumberFinished";
import { stagingFinding } from "./stagingFinding";

/** The box goes to places at half of the time. */
const goes = (...ids: readonly string[]): ITimed =>
  timeStaging(createDrive(ids.map((id) => goalOnPlace(id, atMoment("half"), onBody("box"), { x: 1, y: 0, z: 1 }))));
const numberOf = ({ staging }: ITimed, id: string): number => staging.statements.findIndex(({ address }) => address.path[0] === id);

/** One coordinate that sets off from a value and rises by so much each second. */
const pieces = (body: number, start: number, end: number, value: number, rate: number): IAutoMovieResolvedPieces => ({
  body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(value),
  coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(value, rate, 0, 0) }],
});

/** A movement that states nothing but some curves. */
const finishedOf = (entries: readonly IAutoMovieResolvedPieces[], rest: Partial<IFinished> = {}): IFinished => ({
  movement: { stated: [], led: [], taken: [], added: EMPTY_LAYER, corrections: [], raised: [], moved: [], masses: [], pieces: entries, slips: [], runs: [], outside: EMPTY_OUTSIDE },
  loose: [], held: [], rounds: [], assumed: [], untested: [], violations: [], told: [], ...rest,
});

const runOf = (body: number, start: number, end: number, laid: readonly IAutoMovieResolvedPieces[] = []): ILooseRun => ({
  interval: { start, end }, pieces: laid, loose: [], loads: [], events: [], fits: `of ${body}`, parted: [`parted ${body}`], kept: [],
  end: [{ part: { body, link: null, loose: null }, places: new Float64Array(7), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
});
const requestOf = (...bodies: readonly number[]): ILooseRequest => ({
  from: 0, to: 1, leaders: Int32Array.of(), readers: Int32Array.of(), members: bodies.map((body) => ({ part: { body, link: null, loose: null }, from: 0, to: 1 })),
});

const BOX: number = 2;
const ORIGIN = { x: 0, y: 0, z: 0 };
const told = (reason: string) =>
  stagingFinding({ kind: "missed", segments: [], value: null, expected: "", reason, fix: "" });

describe("Finished movement in front of a new leg", (): void => {
  const plan: ITimed = goes("a");
  const whole: IFinished = finishedOf([pieces(0, 0, 4, 0, 1), pieces(BOX, 0, 4, 5, 1)]);
  const front: IFinished = cutFinished(whole, plan, new Set([BOX]), 1);
  const behind: IFinished = finishedOf([pieces(0, 0, 4, 9, 9), pieces(BOX, 0, 4, 7, -1)]);
  const joined = joinFinished({ front, behind, timed: plan, bodies: new Set([BOX]), second: 1 }).movement.pieces;

  test("the curves of a body that begins anew follow each other in one entry", (): void => {
    assert.deepEqual(joined.map(({ body, interval }) => [body, interval.start, interval.end]), [[0, 0, 4], [BOX, 0, 4]]);
    const curve = joined[1]!.coordinates[0]!;
    assert.deepEqual([...curve.times], [0, 1, 4]);
    // The later one is 7 at its own begin and falls by one each second, so it is 6 at the seam.
    assert.deepEqual([...curve.coefficients], [5, 1, 0, 0, 6, -1, 0, 0]);
  });

  test("a body that nothing concerns keeps what was finished", (): void => {
    assert.equal(joined[0], whole.movement.pieces[0]);
  });

  test("something that stands before or behind keeps its number", (): void => {
    const still: IAutoMovieResolvedPieces = { ...pieces(BOX, 0, 4, 5, 0), coordinates: [null] };
    const cut = cutFinished(finishedOf([still]), plan, new Set([BOX]), 1);
    const same = joinFinished({ front: cut, behind: finishedOf([still]), timed: plan, bodies: new Set([BOX]), second: 1 }).movement.pieces;
    assert.deepEqual([same.length, same[0]!.coordinates], [1, [null]]);
    const moves = joinFinished({ front: cut, behind, timed: plan, bodies: new Set([BOX]), second: 1 }).movement.pieces.at(-1)!;
    assert.deepEqual([...moves.coordinates[0]!.coefficients], [5, 0, 0, 0, 6, -1, 0, 0]);
  });

  test("what was told of a body that begins anew goes from the second on, and the rest stays", (): void => {
    const rows = [["early", 0.5, "box"], ["late", 2, "box"], ["other", 2, "cart"], ["times", 2, null], ["always", null, null]] as const;
    const all: IFinished = finishedOf([], { told: rows.map(([reason, second, body]) => ({ finding: told(reason), second, bodies: body === null ? [] : [body] })) });
    assert.deepEqual(cutFinished(all, plan, new Set([BOX]), 1).told.map(({ finding }) => finding.reason), ["early", "other", "always"]);
  });
});

describe("What a check found missed in legs", (): void => {
  const plan: ITimed = goes("a");
  const missed = (body: number, start: number, end: number): IFinished["violations"][number] => ({
    of: { type: "limit", body: plan.staging.bodies[body]!.id, part: "root", field: "support", limit: { value: 0, unit: "m" } },
    statement: -1, bodies: Int32Array.of(body), interval: { start, end }, worst: end, remains: { value: -0.1, unit: "m" },
  });

  test("the leg before keeps what lies before the second, of any body, and the leg behind tells the rest", (): void => {
    const front = cutFinished(finishedOf([], { violations: [missed(0, 0, 1), missed(BOX, 0.5, 1), missed(0, 1, 2)] }), plan, new Set([BOX]), 1);
    const behind = finishedOf([], { violations: [missed(0, 1, 3)] });
    const { violations } = joinFinished({ front, behind, timed: plan, bodies: new Set([BOX]), second: 1 });
    assert.deepEqual(violations, [missed(0, 0, 1), missed(BOX, 0.5, 1), missed(0, 1, 3)]);
  });

  test("it follows the numbers of its bodies, and goes with the last of them", (): void => {
    const pair = { ...missed(0, 0, 1), bodies: Int32Array.of(0, 1) };
    const statements: Int32Array = new Int32Array(plan.staging.statements.length).fill(-1);
    const { violations } = renumberFinished(
      finishedOf([], { violations: [pair, missed(1, 0, 1), { ...pair, statement: 0 }] }), { bodies: Int32Array.of(1, -1, 0), statements }, plan.schedule.phases,
    );
    assert.deepEqual(violations.map(({ bodies }) => [...bodies]), [[1]]);
  });
});

describe("Finished movement in the numbers of another reading", (): void => {
  const [before, after] = [goes("gone", "stays"), goes("new", "newer", "stays")];

  test("a statement keeps what was said of it, and one that is gone takes that along", (): void => {
    const assumed = ["gone", "stays"].map((id) => ({ statement: numberOf(before, id), what: { type: "duration" as const } }));
    const moved = renumberFinished(finishedOf([pieces(BOX, 0, 4, 5, 1)], { assumed }), numbersBetween(before.staging, after.staging), after.schedule.phases);
    assert.deepEqual(moved.assumed.map(({ statement }) => statement), [numberOf(after, "stays")]);
    assert.deepEqual(moved.movement.pieces, [pieces(BOX, 0, 4, 5, 1)]);
  });

  test("an impact follows the numbers of its bodies, and goes with one that is gone", (): void => {
    const part = (body: number) => ({ body, link: null, loose: null });
    const event = { second: 1, statement: -1, kind: "impact" as const, a: part(0), b: part(1), point: ORIGIN, impulse: ORIGIN, normal: ORIGIN, speed: 1 };
    const run: ILooseRun = { ...runOf(0, 0, 4), events: [event, { ...event, b: part(BOX) }, { ...event, b: null }] };
    const course = { bodies: Int32Array.of(0, 1, BOX), members: "", before: null, runs: [run], stopped: [] };
    const statements: Int32Array = new Int32Array(before.staging.statements.length).fill(-1);
    const moved = renumberFinished(finishedOf([], { loose: [course] }), { bodies: Int32Array.of(1, 0, -1), statements }, after.schedule.phases);
    assert.deepEqual(moved.loose[0]!.runs[0]!.events.map(({ a, b }) => [a.body, b?.body ?? null]), [[1, 0], [1, null]]);
  });

  test("a finding is placed in the declaration, from the begin of its statement on", (): void => {
    const finding = stagingFinding({ kind: "missed", segments: ["statements", numberOf(before, "stays")], value: null, expected: "", reason: "", fix: "" });
    const [placed, named] = placeTold(before.staging, before, [{ finding, second: null }, { finding, second: 1.5 }]);
    assert.deepEqual([placed!.second, placed!.bodies, named!.second], [2, ["box"], 1.5]);
    assert.deepEqual(placeTold(before.staging, before, [{ finding: told("times"), second: null }]).map(({ second, bodies }) => [second, bodies]), [[null, []]]);
  });
});

describe("Up to which second a body is finished", (): void => {
  test("it is up to the begin of its first step with work, and to the end without one", (): void => {
    const plan: ITimed = goes("a");
    const steps: ReadonlySet<number> = new Set(plan.steps.keys());
    assert.deepEqual([...finishedSeconds(plan, [], steps)], plan.staging.bodies.map(() => Infinity));
    const own: readonly number[] = [...steps].filter((step) => plan.steps[step]!.stretches.some(({ body }) => body === BOX));
    const open: Float64Array = finishedSeconds(plan, [], new Set([...steps].filter((step) => !own.includes(step))));
    assert.equal(open[BOX], 0);
    assert.equal(open[0], Infinity);
  });
});

describe("Runs of loose things", (): void => {
  test("what a run states takes the place of the movement over its seconds alone", (): void => {
    const run = runOf(0, 1, 2, [pieces(0, 1, 2, 8, 0)]);
    const laid = layRuns([pieces(0, 0, 4, 0, 1), pieces(1, 0, 4, 0, 1)], [run]);
    assert.deepEqual(laid.map(({ body, interval }) => [body, interval.start, interval.end]), [[0, 0, 1], [0, 1, 2], [0, 2, 4], [1, 0, 4]]);
    assert.deepEqual(laid.slice(0, 3).map(({ coordinates }) => [...coordinates[0]!.coefficients]), [[0, 1, 0, 0], [8, 0, 0, 0], [2, 1, 0, 0]]);
  });

  test("a request goes on from the run of the same things that ends at the second", (): void => {
    const [first, second] = [runOf(0, 0, 1), runOf(1, 0, 1)];
    const courses = [{ runs: [first] }, { runs: [second] }];
    assert.equal(continueRuns(courses, requestOf(0), 1), first);
    assert.equal(continueRuns(courses, requestOf(0), 2), null);
    assert.equal(continueRuns(courses, requestOf(2), 1), null);
  });

  test("things that meet bring their states and what has parted, without what they remember", (): void => {
    const met = continueRuns([{ runs: [runOf(0, 0, 1)] }, { runs: [runOf(1, 0.5, 1)] }], requestOf(0, 1), 1);
    assert.deepEqual([met!.end.length, met!.fits, met!.parted], [2, "", ["parted 0", "parted 1"]]);
    // The other way round one of two that ran together leaves the other one behind.
    const pair: ILooseRun = { ...runOf(0, 0, 1), end: [...runOf(0, 0, 1).end, ...runOf(1, 0, 1).end] };
    const alone = continueRuns([{ runs: [pair] }], requestOf(1), 1);
    assert.deepEqual([alone!.end.map(({ part }) => part.body), alone!.fits], [[1], ""]);
  });

  test("the name of what runs together does not depend on its order or its numbers", (): void => {
    const { staging } = goes();
    assert.equal(looseKey(staging, requestOf(0, 1)), looseKey(staging, requestOf(1, 0)));
    assert.equal(looseKey(staging, requestOf(0)), looseKey({ bodies: [staging.bodies[1]!, staging.bodies[0]!] }, requestOf(1)));
  });
});
