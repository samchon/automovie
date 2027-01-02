import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IFinished } from "./IFinished";
import { cutFinished } from "./cutFinished";
import { finishedSeconds } from "./finishedSeconds";
import { joinFinished } from "./joinFinished";
import { numbersBetween } from "./numbersBetween";
import { placeTold } from "./placeTold";
import { preparePlaces } from "./preparePlaces";
import { renumberFinished } from "./renumberFinished";

/** The box goes to places at half of the time. */
const goes = (...ids: readonly string[]): AutoMovieKinematicsStepPlaying.ITimed =>
  timeStaging(createDrive(ids.map((id) => goalOnPlace(id, atMoment("half"), onBody("box"), { x: 1, y: 0, z: 1 }))));
const numberOf = ({ staging }: AutoMovieKinematicsStepPlaying.ITimed, id: string): number => staging.statements.findIndex(({ address }) => address.path[0] === id);

/** One coordinate that sets off from a value and rises by so much each second. */
const pieces = (body: number, start: number, end: number, value: number, rate: number): IAutoMovieResolvedPieces => ({
  body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(value),
  coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(value, rate, 0, 0) }],
});

/** A movement that states nothing but some curves. */
const finishedOf = (entries: readonly IAutoMovieResolvedPieces[], rest: Partial<IFinished> = {}): IFinished => ({
  movement: { stated: [], led: [], taken: [], added: AutoMovieKinematicsMovementJoining.EMPTY_LAYER, corrections: [], raised: [], moved: [], masses: [], pieces: entries, slips: [], runs: [], outside: AutoMovieKinematicsMovementJoining.EMPTY_OUTSIDE },
  loose: [], held: [], rounds: [], assumed: [], untested: [], violations: [], told: [], ...rest,
});

const runOf = (body: number, start: number, end: number, laid: readonly IAutoMovieResolvedPieces[] = []): AutoMovieKinematicsLooseStopping.ILooseRun => ({
  interval: { start, end }, pieces: laid, loose: [], loads: [], events: [], fits: `of ${body}`, parted: [`parted ${body}`], kept: [],
  end: [{ part: { body, link: null, loose: null }, places: new Float64Array(7), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
});

const BOX: number = 2;
const ORIGIN = { x: 0, y: 0, z: 0 };
const told = (reason: string) =>
  AutoMovieKinematicsFindingPlacing.write({ kind: "missed", segments: [], value: null, expected: "", reason, fix: "" });

describe("Finished movement in front of a new leg", (): void => {
  const plan: AutoMovieKinematicsStepPlaying.ITimed = goes("a");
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

  test("a clipped incoming cubic keeps its holder and coefficients across a decision", () => {
    const second = 0.55;
    const bodies = new Set([BOX]);
    const start = 0.4404563271397517;
    const end = 0.5845436728602483;
    const input = pieces(BOX, start, end, -28, -80);
    const coefficients = Float64Array.of(-28, -80, -30, 15);
    const curve = { ...input.coordinates[0]!, coefficients };
    for (const holder of [8, 9]) {
      const source = finishedOf([{ ...input, holder, coordinates: [curve] }]);
      const clipped = cutFinished(source, plan, bodies, second);
      const prefix = clipped.movement.pieces[0]!;
      assert.equal(prefix.holder, holder);
      assert.deepEqual(prefix.coordinates[0]!.times, Float64Array.of(start, second));
      assert.deepEqual(prefix.coordinates[0]!.coefficients, coefficients);
      const tail = finishedOf([{ ...pieces(BOX, second, 1, -40, 2), holder }]);
      const joined = joinFinished({ front: clipped, behind: tail, timed: plan, bodies, second });
      const [result] = joined.movement.pieces;
      assert.equal(result!.holder, holder);
      assert.deepEqual(result!.coordinates[0]!.times, Float64Array.of(start, second, 1));
      assert.deepEqual(result!.coordinates[0]!.coefficients.slice(0, 4), coefficients);
      assert.deepEqual(curve.times, Float64Array.of(start, end));
    }
  });

  test("a body that nothing concerns keeps what was finished", (): void => {
    assert.equal(joined[0], whole.movement.pieces[0]);
  });

  test("one entry behind many leaves all others as they are, in the order of the bodies and of time", (): void => {
    const many: readonly IAutoMovieResolvedPieces[] = [0, 1, 2, 3].flatMap((second) => [pieces(0, second, second + 1, 0, 1), pieces(1, second, second + 1, 0, 1)]);
    const next: IAutoMovieResolvedPieces = pieces(0, 5, 6, 7, 1);
    const { movement } = joinFinished({ front: finishedOf(many), behind: finishedOf([next]), timed: plan, bodies: new Set([0]), second: 5 });
    const ofBody = (body: number) => many.filter((one) => one.body === body);
    const wanted: readonly IAutoMovieResolvedPieces[] = [...ofBody(0), next, ...ofBody(1)];
    assert.equal(movement.pieces.length, wanted.length);
    movement.pieces.forEach((one, index) => assert.equal(one, wanted[index]));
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

  test("a cut after renumbering takes each finding from the run actually used", (): void => {
    const course = (body: number) => ({
      bodies: Int32Array.of(body), leaders: new Int32Array(0), members: String(body), before: null,
      runs: [{ ...runOf(body, 0, 4), findings: [told(`whole ${body}`)] }],
      stopped: [{ ...runOf(body, 0, 1), findings: [told(`cut ${body}`)] }],
    });
    const original = finishedOf([], { loose: [course(0), course(BOX)] });
    const restaged = renumberFinished(
      original,
      { bodies: Int32Array.of(BOX, 1, 0), statements: new Int32Array(0) },
      plan.schedule.phases,
    );
    const selected = cutFinished(restaged, plan, new Set([BOX]), 1);
    assert.deepEqual(selected.loose.flatMap(({ runs }) => runs.map((run) => [
      run.end[0]!.part.body, run.interval, run.findings?.map((finding) => finding.reason),
    ])), [
      [BOX, { start: 0, end: 1 }, ["cut 0"]],
      [0, { start: 0, end: 4 }, [`whole ${BOX}`]],
    ]);
    assert.equal(original.loose[0]!.runs[0]!.findings![0]!.reason, "whole 0");
  });
});

describe("What a check found missed in legs", (): void => {
  const plan: AutoMovieKinematicsStepPlaying.ITimed = goes("a");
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

  test("where every number stays, the finished parts are the same objects", (): void => {
    const run = runOf(0, 0, 4);
    const course = { bodies: Int32Array.of(0), leaders: new Int32Array(0), members: "", before: null, runs: [run], stopped: [] };
    const finished: IFinished = finishedOf([pieces(BOX, 0, 4, 5, 1)], { loose: [course] });
    const moved = renumberFinished(finished, numbersBetween(before.staging, before.staging), before.schedule.phases);
    assert.equal(moved.movement.pieces, finished.movement.pieces);
    assert.equal(moved.loose[0]!.runs[0], run);
  });

  test("an impact follows the numbers of its bodies, and goes with one that is gone", (): void => {
    const part = (body: number) => ({ body, link: null, loose: null });
    const event = { second: 1, statement: -1, kind: "impact" as const, a: part(0), b: part(1), point: ORIGIN, impulse: ORIGIN, normal: ORIGIN, speed: 1 };
    const run: AutoMovieKinematicsLooseStopping.ILooseRun = {
      ...runOf(0, 0, 4),
      simulated: [0, 1, BOX].map((body) => ({ body, part: "line", interval: { start: 0, end: 4 } })),
      events: [event, { ...event, b: part(BOX) }, { ...event, b: null }],
    };
    const course = { bodies: Int32Array.of(0, 1, BOX), leaders: Int32Array.of(BOX, 1), members: "", before: null, runs: [run], stopped: [] };
    const statements: Int32Array = new Int32Array(before.staging.statements.length).fill(-1);
    const moved = renumberFinished(finishedOf([], { loose: [course] }), { bodies: Int32Array.of(1, 0, -1), statements }, after.schedule.phases);
    assert.deepEqual(moved.loose[0]!.runs[0]!.simulated?.map(({ body }) => body), [1, 0]);
    assert.deepEqual(moved.loose[0]!.runs[0]!.events.map(({ a, b }) => [a.body, b?.body ?? null]), [[1, 0], [1, null]]);
    assert.deepEqual([moved.loose[0]!.bodies, moved.loose[0]!.leaders], [Int32Array.of(0, 1), Int32Array.of(0)]);
  });

  test("a finding is placed in the declaration, from the begin of its statement on", (): void => {
    const finding = AutoMovieKinematicsFindingPlacing.write({ kind: "missed", segments: ["statements", numberOf(before, "stays")], value: null, expected: "", reason: "", fix: "" });
    const [placed, named] = placeTold(before.staging, before, [{ finding, second: null }, { finding, second: 1.5 }]);
    assert.deepEqual([placed!.second, placed!.bodies, named!.second], [2, ["box"], 1.5]);
    assert.deepEqual(placeTold(before.staging, before, [{ finding: told("times"), second: null }]).map(({ second, bodies }) => [second, bodies]), [[null, []]]);
  });

  test("the statements are located once, by the first finding that asks", (): void => {
    let located: number = 0;
    const { staging } = before;
    const placesOf = preparePlaces({ staging: staging.staging, get statements() { ++located; return staging.statements; } });
    assert.deepEqual(placeTold(staging, before, [], placesOf), []);
    assert.equal(located, 0);
    const finding = { ...told("missed"), segments: ["statements", numberOf(before, "stays")] };
    for (let time: number = 0; time < 2; ++time)
      assert.deepEqual(placeTold(staging, before, [{ finding, second: null }], placesOf)[0]!.bodies, ["box"]);
    assert.equal(located, 1);
  });
});

describe("Up to which second a body is finished", (): void => {
  test("it is up to the begin of its first step with work, and to the end without one", (): void => {
    const plan: AutoMovieKinematicsStepPlaying.ITimed = goes("a");
    const steps: ReadonlySet<number> = new Set(plan.steps.keys());
    assert.deepEqual([...finishedSeconds(plan, [], steps)], plan.staging.bodies.map(() => Infinity));
    const own: readonly number[] = [...steps].filter((step) => plan.steps[step]!.stretches.some(({ body }) => body === BOX));
    const open: Float64Array = finishedSeconds(plan, [], new Set([...steps].filter((step) => !own.includes(step))));
    assert.equal(open[BOX], 0);
    assert.equal(open[0], Infinity);
  });
});
