import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { layRuns } from "../piece-joining/layRuns";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { continueRuns } from "./continueRuns";
import { looseKey } from "./looseKey";

/** The box goes to places at half of the time. */
const goes = (...ids: readonly string[]): ITimed =>
  timeStaging(createDrive(ids.map((id) => goalOnPlace(id, atMoment("half"), onBody("box"), { x: 1, y: 0, z: 1 }))));

/** One coordinate that sets off from a value and rises by so much each second. */
const pieces = (body: number, start: number, end: number, value: number, rate: number): IAutoMovieResolvedPieces => ({
  body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(value),
  coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(value, rate, 0, 0) }],
});

const runOf = (body: number, start: number, end: number, laid: readonly IAutoMovieResolvedPieces[] = []): ILooseRun => ({
  interval: { start, end }, pieces: laid, loose: [], loads: [], events: [], fits: `of ${body}`, parted: [`parted ${body}`], kept: [],
  end: [{ part: { body, link: null, loose: null }, places: new Float64Array(7), speeds: new Float64Array(6), rest: null, memory: new Float64Array(0) }],
});
const requestOf = (...bodies: readonly number[]): ILooseRequest => ({
  from: 0, to: 1, leaders: Int32Array.of(), readers: Int32Array.of(), members: bodies.map((body) => ({ part: { body, link: null, loose: null }, from: 0, to: 1 })),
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
