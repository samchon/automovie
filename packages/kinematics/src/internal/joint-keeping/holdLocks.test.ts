import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { ILocked } from "./ILocked";
import { holdLocks } from "./holdLocks";
import { listStated } from "./listStated";
import { releaseLocks } from "./releaseLocks";
import { releasesAt } from "./releasesAt";
import { stopsOfLocks } from "./stopsOfLocks";

const LIFE = { start: 0, end: 4 };
/** Degrees per second of the first hinge, which goes on evenly for the whole time. */
const SPEED: number = 10;
const MASS: number = 2;

/** A crane of two hinges about the upright line, whose first part alone has a mass, 0.5 m from the first hinge. */
const REACH: IAutoMovieRig = createReachRig("crane", ["y", "y"], 1, 0);
const CRANE: IAutoMovieRig = {
  ...REACH,
  links: REACH.links.map((link) => ({
    ...link,
    mass: { mass: link.id === "h0Link" ? MASS : 0, centre: { x: 0, y: 0, z: 0.5 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
  })),
};

const lock = (id: string, from: string, to: string, hinges: readonly string[], more: object = {}): IAutoMovieStagingStatement => ({
  type: "lock", id, during: spanOf(atMoment(from), atMoment(to)),
  coordinates: hinges.map((of) => ({ body: "crane", of, axis: "turn" })), ...more,
});
const time = (statements: readonly IAutoMovieStagingStatement[]): ITimed => timeStaging({
  ...TRIAL_SETTING, id: "locks", end: atMoment("4"),
  bodies: [placeBody("crane", CRANE, {}, true)],
  statements: [...[0, 1, 2, 3, 4].map((second) => momentAt(`${second}`, second)), ...statements],
});
const PIECES: readonly IAutoMovieResolvedPieces[] = [{
  body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
  coordinates: [lineCurve("scalar", 0, 4, [0], [4 * SPEED]), null], still: new Float64Array(2),
}];

/** Value and rate of the first hinge. */
function hingeAt(pieces: readonly IAutoMovieResolvedPieces[], second: number, side: AutoMovieCompilerSide): readonly [number, number] {
  const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(1), new Float64Array(1)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(pieces[0]!.coordinates[0]!, second, side, value, rate);
  return [value[0]!, rate[0]!];
}
function lay(timed: ITimed, locked: readonly ILocked[]): readonly IAutoMovieResolvedPieces[] {
  const laid = releaseLocks(timed, PIECES, locked);
  assert.ok(laid.success);
  return laid.value;
}

describe("A lock", (): void => {
  const { distance, angle } = TRIAL_SETTING.tolerance;

  test("joint readers share declaration numbers and read each new clock and movement", () => {
    const initial = time([lock("catch", "1", "3", ["h0"])]);
    let visits = 0;
    const statements = initial.staging.statements.map((one) =>
      one.statement.type !== "instant" ? one : {
        ...one,
        get statement() {
          ++visits;
          return one.statement;
        },
      });
    const timed = { ...initial, staging: { ...initial.staging, statements } };
    const index = statements.findIndex(({ statement }) => statement.type === "lock");
    visits = 0;
    const first = holdLocks(timed, PIECES);
    assert.equal(first[0]!.value, SPEED);
    const once = visits;
    assert.ok(once > 0);
    const seconds = timed.schedule.seconds.slice();
    seconds[statements[index]!.from] = 2;
    const retimed = { ...timed, schedule: { ...timed.schedule, seconds } };
    assert.equal(holdLocks(retimed, PIECES)[0]!.value, 2 * SPEED);
    const paused = [{ ...PIECES[0]!, coordinates: [null, null], still: Float64Array.of(-3, 0) }];
    assert.equal(holdLocks(timed, paused)[0]!.value, -3);
    assert.deepEqual(releasesAt(timed, 0, LIFE), []);
    assert.equal(visits, once);
    const removed = { ...timed.staging, statements: statements.filter((_, i) => i !== index) };
    assert.deepEqual(holdLocks({ ...timed, staging: removed }, PIECES), []);
    assert.deepEqual(holdLocks(timed, PIECES), first);
  });

  test("keeps the value that is there, and goes on from it until the next reading", (): void => {
    const timed: ITimed = time([lock("first", "1", "2", ["h0"]), lock("second", "3", "4", ["h0"])]);
    const locked: readonly ILocked[] = holdLocks(timed, PIECES);
    assert.deepEqual(locked.map(({ coordinate, interval }) => [coordinate, interval]), [[0, { start: 1, end: 2 }], [0, { start: 3, end: 4 }]]);
    locked.forEach(({ value, rate }, index) => {
      near(value, SPEED * (1 + 2 * index), angle, "the value just before");
      near(rate, SPEED, angle, "the rate that stops");
    });

    const pieces: readonly IAutoMovieResolvedPieces[] = lay(timed, locked);
    for (const second of [1.25, 1.5, 2])
      // The value is handed on and not calculated again.
      assert.equal(hingeAt(pieces, second, "left")[0], locked[0]!.value);
    near(hingeAt(pieces, 0.5, "left")[0], SPEED / 2, angle, "before the lock");
    const [value, rate] = hingeAt(pieces, 2, "right");
    near(value, SPEED, angle, "it sets out from its value");
    near(rate, 0, angle, "and from rest");
    const [reached, speed] = hingeAt(pieces, 3, "left");
    near(reached, 3 * SPEED, angle, "the next lock finds what it was read from");
    near(speed, SPEED, angle, "with its rate");
    assert.equal(hingeAt(pieces, 3.5, "left")[0], locked[1]!.value);
  });

  test("on two hinges lets both go in one correction and one fold", (): void => {
    const timed: ITimed = time([lock("both", "1", "2", ["h0", "h1"])]);
    const [piece]: readonly IAutoMovieResolvedPieces[] = PIECES;
    const both: readonly IAutoMovieResolvedPieces[] = [{ ...piece!, coordinates: [piece!.coordinates[0]!, lineCurve("scalar", 0, 4, [0], [2 * SPEED])] }];
    const folds: number[] = [];
    const laid = releaseLocks({
      ...timed, passes: { ...timed.passes, foldMotion: (props) => { folds.push(props.corrections.length); return timed.passes.foldMotion(props); } },
    }, both, holdLocks(timed, both));
    assert.ok(laid.success);
    assert.deepEqual(folds, [1]);
    laid.value[0]!.coordinates.forEach((curve, coordinate) => {
      const [value, rate]: readonly [Float64Array, Float64Array] = [new Float64Array(1), new Float64Array(1)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve!, 2, "right", value, rate);
      near(value[0]!, SPEED / (1 + coordinate), angle, "it sets out from its value");
      near(rate[0]!, 0, angle, "and from rest");
    });
  });

  test("on what would not have moved changes nothing", (): void => {
    const timed: ITimed = time([lock("still", "1", "2", ["h1"])]);
    const locked: readonly ILocked[] = holdLocks(timed, PIECES);
    assert.deepEqual(locked.map(({ coordinate, value, rate }) => [coordinate, value, rate]), [[1, 0, 0]]);
    assert.deepEqual(lay(timed, locked), PIECES);
    const stops = stopsOfLocks(timed, PIECES, locked);
    assert.deepEqual(stops, { success: true, value: [] });
  });

  test("within another one keeps the value of that one", (): void => {
    const timed: ITimed = time([lock("outer", "1", "3", ["h0"]), lock("inner", "2", "4", ["h0"])]);
    const locked: readonly ILocked[] = holdLocks(timed, PIECES);
    assert.deepEqual(locked.map(({ rate }) => rate > 0), [true, false]);
    assert.equal(locked[0]!.value, locked[1]!.value);
    const pieces: readonly IAutoMovieResolvedPieces[] = lay(timed, locked);
    for (const second of [2, 3, 4]) assert.equal(hingeAt(pieces, second, "left")[0], locked[0]!.value);
  });

  test("a sum stands only while both of its leaders stand", (): void => {
    const timed = time([lock("first", "1", "3", ["h0"]), lock("second", "2", "4", ["h1"])]);
    const body = timed.staging.bodies[0]!;
    const rig = {
      ...body.rig,
      coordinates: [...body.rig.coordinates, { ...body.rig.coordinates[0]!, of: "sum" }],
      couplings: [{
        type: "sum" as const, coordinates: Int32Array.of(0, 1, 2),
        factors: Float64Array.of(1, 1, -1), least: 0, most: 0,
      }],
    };
    const pieces = [{
      ...PIECES[0]!, coordinates: [...PIECES[0]!.coordinates, PIECES[0]!.coordinates[0]!], still: new Float64Array(3),
    }];
    const locked = holdLocks({ ...timed, staging: { ...timed.staging, bodies: [{ ...body, rig }] } }, pieces);
    assert.deepEqual(locked.map(({ coordinate, interval: { start, end } }) => [coordinate, start, end]),
      [[0, 1, 3], [1, 2, 4], [2, 2, 3]]);
  });

  test("an overlapping extension keeps the follower still without stopping it twice", (): void => {
    const timed = time([lock("first", "1", "3", ["h0"]), lock("second", "2", "4", ["h0"])]);
    const body = timed.staging.bodies[0]!;
    const rig = {
      ...body.rig,
      couplings: [{ type: "table" as const, leader: 0, follower: 1, rows: Float64Array.of(0, 0, 40, 40) }],
    };
    const curve = PIECES[0]!.coordinates[0]!;
    const locked = holdLocks({ ...timed, staging: { ...timed.staging, bodies: [{ ...body, rig }] } },
      [{ ...PIECES[0]!, coordinates: [curve, curve] }]);
    assert.deepEqual(locked.filter((one) => one.coordinate === 1)
      .map(({ interval: { start, end }, value, rate }) => [start, end, value, rate]),
    [[1, 3, SPEED, SPEED], [3, 4, SPEED, 0]]);
  });

  test("with a predicate holds only where that was decided", (): void => {
    const timed: ITimed = time([lock("caught", "1", "4", ["h0"], {
      while: { type: "within", measure: { type: "coordinate", coordinate: { body: "crane", of: "h1", axis: "turn" } }, within: { most: 1 } },
    })]);
    const statement: number = timed.staging.statements.findIndex((one) => one.statement.type === "lock");
    assert.deepEqual(listStated(timed.staging.statements[statement]!), [{ body: 0, coordinate: 0 }]);
    assert.deepEqual(holdLocks(timed, PIECES), []);
    const locked: readonly ILocked[] = holdLocks({ ...timed, opened: new Map([[statement, [{ start: 0, end: 1.5 }, { start: 2, end: 2.5 }]]]) }, PIECES);
    assert.deepEqual(locked.map(({ interval }) => interval), [{ start: 1, end: 1.5 }, { start: 2, end: 2.5 }]);
  });

  test("on a moving part takes its momentum away", (): void => {
    const timed: ITimed = time([lock("first", "1", "2", ["h0"])]);
    const stops = stopsOfLocks(timed, PIECES, holdLocks(timed, PIECES));
    assert.ok(stops.success);
    const [stop, ...rest] = stops.value;
    assert.ok(stop);
    assert.deepEqual([rest.length, stop.second, Array.from(stop.coordinates)], [0, 1, [0]]);
    // The centre lies half a metre from the axis, turned about +Y by what the hinge has turned until then.
    const turned: number = (SPEED * Math.PI) / 180;
    const momentum: number = MASS * turned * 0.5;
    near(stop.impulse.x, -momentum * Math.cos(turned), MASS * distance, "across the arm");
    near(stop.impulse.z, momentum * Math.sin(turned), MASS * distance, "along the arm of the begin");
    near(stop.impulse.y, 0, MASS * distance, "upright");
    near(stop.at.x, 0.5 * Math.sin(turned), distance, "the centre");
  });
});
