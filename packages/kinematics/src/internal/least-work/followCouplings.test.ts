import { nclose } from "@automovie/config";
import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";
import { followCouplings } from "./followCouplings";
import { followRange } from "./followRange";
import { prepareTablePieces } from "./prepareTablePieces";

interface IChain {
  readonly reads: number;
  readonly result: IAutoMovieResolvedPieces;
}

interface IStart {
  readonly of: string;
  readonly value: number;
}

test.each([8, 16])("siblings share the moving leader's pieces across %i different tables", (count) => {
  const couplings: IAutoMovieRigCouplingTable[] = Array.from({ length: count }, (_, i) => ({
    type: "table", id: "law" + i, leader: { of: "j1" }, follower: { of: "j" + (i + 2) },
    rows: [0, 3, 6, 8 + i / 8, 12].map((leader) => ({
      leader, follower: leader * (leader - i) / 4,
    })),
  }));
  const { staging } = stageBases([{
    ...drawRig([-1, ...Array<number>(count + 1).fill(0)], (link) =>
      link === 1 ? { range: { least: 0, most: 12 } } : {}), couplings,
  }], [[]], [], 2);
  const coefficients = Float64Array.of(0, 0, 36, -24, 12, 0, -36, 24);
  let reads = 0;
  const leader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1, 2),
    get coefficients() { ++reads; return coefficients; },
  };
  const run = (selected: readonly IAutoMovieResolvedRig.ICoupling[]) => {
    const body = staging.bodies[0]!;
    return followCouplings({
      ...staging, bodies: [{ ...body, rig: { ...body.rig, couplings: selected } }],
    }, 0, { start: 0, end: 2 }, new Set([0]), {
      coordinates: [leader, ...Array<null>(count).fill(null)], still: new Float64Array(count + 1),
    });
  };
  const laws = staging.bodies[0]!.rig.couplings;
  const together = run(laws);
  const shared = reads;
  reads = 0;
  for (const [i, law] of laws.entries()) {
    const alone = run([law]);
    assert.ok(alone.coordinates[i + 1]);
    assert.deepEqual(together.coordinates[i + 1], alone.coordinates[i + 1]);
  }
  assert.ok(reads >= 2 * count);
  assert.ok(shared <= 2, String(shared));

  const table = prepareTablePieces(listLedCoordinates(staging.bodies[0]!.rig));
  assert.ok(table);
  const first = table(0, leader, 0, 1)!;
  const crossed = first.interior(3);
  assert.equal(crossed.length, 1);
  assert.equal(table(0, leader, 0, 1)!.interior(3), crossed);
  assert.notDeepEqual(table(0, leader, 1, 1)!.interior(3), crossed);
  assert.equal(table(0, leader, 0, 0.1)!.interior(3).length, 0);
  const stationary = { ...leader, coefficients: new Float64Array(8) };
  assert.equal(table(0, stationary, 0, 1)!.interior(3).length, 0);
  assert.equal(table(1, leader, 0, 1), undefined);
});

test("a one-way tie takes its follower along forward and leaves it there on the way back", (): void => {
  const { carryTies, engageTies } = AutoMovieGeometryRigRoomOperations;
  const rig: IAutoMovieRig = {
    ...drawRig([-1, 0, 1]),
    couplings: [{
      type: "table", id: "catch", leader: { of: "j1" }, follower: { of: "j2" }, repeats: true, at: "engaged", oneWay: { toward: "greater" },
      rows: [{ leader: 0, follower: 0 }, { leader: 360, follower: 720 }],
    }],
  };
  /** Lay the leader through some angles, one each second, and read both hinges at a second. */
  function play(angles: readonly number[]) {
    const { staging, schedule }: ReturnType<typeof stageBases> = stageBases([rig], [[]], [{
      from: 0, to: angles.length - 1, keys: angles.map((value, second) => [second, [{ of: "j1", value }]] as const),
    }], angles.length - 1);
    const body: IAutoMovieResolvedBody = staging.bodies[0]!;
    const engaged: IAutoMovieResolvedRig = engageTies(body.rig, carryTies(body.rig, null, [0, 0]));
    const laid: ReturnType<typeof AutoMovieKinematicsBaseLaying.lay> = AutoMovieKinematicsBaseLaying.lay({
      staging: { ...staging, bodies: [{ ...body, rig: engaged }] }, schedule, carried: [],
    });
    assert.ok(laid.success);
    return { rig: body.rig, pieces: laid.value[0]! };
  }
  const read = ({ coordinates, still }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">, coordinate: number, second: number): number =>
    coordinates[coordinate] ? evaluateStagedCurve(coordinates[coordinate], second)[0]! : still[coordinate]!;
  const close = (value: number, wanted: number, name: string): void => assert.ok(nclose(value, wanted, 1e-6), `${name}: ${value} for ${wanted}`);

  const { rig: declared, pieces } = play([0, 15, 5, 15]);
  for (const second of [0.25, 0.5, 0.75, 1]) close(read(pieces, 1, second), 2 * read(pieces, 0, second), `forward at ${second}`);
  for (const second of [1.5, 2]) close(read(pieces, 1, second), 30, `back at ${second}`);
  const back: IAutoMovieResolvedPieces = play([0, -10, -10]).pieces;
  for (const second of [0.5, 1, 2]) close(read(back, 1, second), 0, `only back at ${second}`);

  // Caught at 30 with the leader at 5, it goes along again from there on, by twice the way of the leader.
  const caught: IAutoMovieResolvedRig = engageTies(declared, carryTies(declared, null, [5, 30]));
  const pushed = followRange(caught, caught.couplings[0]!, (one: number): boolean => one === 0, pieces, { start: 2, end: 3 }, (): number => 0.001, 0.001);
  assert.ok(pushed);
  for (const second of [2, 2.5, 3]) close(evaluateStagedCurve(pushed[1], second)[0]!, 20 + 2 * read(pieces, 0, second), `forward again at ${second}`);
});

test("a further joint scales what a table gives its follower", (): void => {
  const rig: IAutoMovieRig = {
    ...drawRig([-1, 0, 0, 0]),
    couplings: [{
      type: "sum", id: "scaled", range: { least: 0, most: 0 },
      terms: [
        { coordinate: { of: "j1" }, factor: 1, times: { of: "j2" }, table: { rows: [{ at: 0, value: 0 }, { at: 20, value: 5 }, { at: 40, value: 15 }] } },
        { coordinate: { of: "j3" }, factor: -1 },
      ],
    }],
  };
  const { staging, schedule }: ReturnType<typeof stageBases> = stageBases([rig], [[{ of: "j2", value: 1 }]], [{
    from: 0, to: 2, keys: [
      [0, [{ of: "j1", value: 0 }, { of: "j2", value: 1 }]], [1, [{ of: "j1", value: 20 }]], [2, [{ of: "j1", value: 40 }, { of: "j2", value: 2 }]],
    ],
  }], 2);
  const laid: ReturnType<typeof AutoMovieKinematicsBaseLaying.lay> = AutoMovieKinematicsBaseLaying.lay({ staging, schedule, carried: [] });
  assert.ok(laid.success);
  const read = (coordinate: number, second: number): number => evaluateStagedCurve(laid.value[0]!.coordinates[coordinate]!, second)[0]!;
  for (const second of [0, 0.25, 0.5, 1, 1.25, 1.75, 2]) {
    const [leader, scale, follower]: readonly number[] = [0, 1, 2].map((coordinate: number): number => read(coordinate, second));
    // The table rises by 1/4 up to 20 degrees and by 1/2 behind them.
    const wanted: number = scale! * (leader! <= 20 ? leader! / 4 : 5 + (leader! - 20) / 2);
    assert.ok(nclose(follower!, wanted, staging.staging.tolerance.angle), `${follower} for ${wanted} at ${second}`);
  }
  assert.ok(nclose(read(2, 2), 30, 1e-6));
});

test("a chain of coupled hinges needs a standing leader only when no base leads it", (): void => {
  function read(count: number, moving: boolean, reverse: boolean = false): IChain {
    const parents: number[] = Array.from({ length: count + 2 }, (_: unknown, i: number): number => i === 0 ? -1 : moving ? i - 1 : 0);
    const couplings: IAutoMovieRigCouplingTable[] = Array.from({ length: count }, (_: unknown, i: number): IAutoMovieRigCouplingTable => ({
      type: "table" as const,
      id: `gear${i}`,
      leader: { of: `j${i + 1}` },
      follower: { of: `j${i + 2}` },
      rows: [{ leader: -40, follower: 40 }, { leader: 40, follower: -40 }],
    }));
    const rig: IAutoMovieRig = { ...drawRig(parents), couplings: reverse ? couplings.reverse() : couplings };
    const start: IStart = { of: "j1", value: 10 };
    const { staging, schedule }: ReturnType<typeof stageBases> = stageBases([rig], [[start]], moving ? [{
      from: 0, to: 1, keys: [[0, [start]], [1, [{ ...start, value: 30 }]]],
    }] : [], 1);
    const body: IAutoMovieResolvedBody = staging.bodies[0]!;
    let reads: number = 0;
    const observed: IAutoMovieResolvedRig.ITable[] = body.rig.couplings.map(
      (one: IAutoMovieResolvedRig.ICoupling): IAutoMovieResolvedRig.ITable => {
        assert.equal(one.type, "table");
        return { ...one, get type(): "table" { ++reads; return one.type; } };
      },
    );
    const laid: ReturnType<typeof AutoMovieKinematicsBaseLaying.lay> = AutoMovieKinematicsBaseLaying.lay({
      staging: { ...staging, bodies: [{ ...body, rig: { ...body.rig, couplings: observed } }] },
      schedule, carried: [],
    });
    assert.ok(laid.success);
    assert.deepEqual(laid.warnings ?? [], []);
    const result: IAutoMovieResolvedPieces = laid.value[0]!;
    // Equal gears turn in opposite directions. Halfway through the stroke
    // the driver is at the mean of its two angles.
    for (const [i, curve] of result.coordinates.entries()) {
      const sign: number = i % 2 === 0 ? 1 : -1;
      assert.ok(nclose(result.still[i]!, sign * 10, 0));
      if (moving) assert.ok(nclose(evaluateStagedCurve(curve, 0.5)[0]!, sign * 20, 0));
      else assert.equal(curve, null);
    }
    return { reads, result };
  }
  const small: IChain = read(4, true);
  const large: IChain = read(8, true);
  const unled: IChain = read(8, false);
  const reversed: IChain = read(8, true, true);
  assert.deepEqual(reversed.result, large.result);
  // In whatever order the couplings stand, each is asked when what leads it gets known.
  const [shorter, longer]: readonly [IChain, IChain] = [read(16, true, true), read(32, true, true)];  assert.ok(
    longer.reads - shorter.reads <= 2.25 * (shorter.reads - reversed.reads),
    `${reversed.reads}, ${shorter.reads} and ${longer.reads} coupling reads`,
  );
  assert.ok(unled.reads > large.reads);
  assert.ok(large.reads <= 2 * small.reads, `${small.reads} to ${large.reads} coupling reads`);
});
