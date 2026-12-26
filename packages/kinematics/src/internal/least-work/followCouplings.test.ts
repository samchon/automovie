import { nclose } from "@automovie/config";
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
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";

interface IChain {
  readonly reads: number;
  readonly result: IAutoMovieResolvedPieces;
}

interface IStart {
  readonly of: string;
  readonly value: number;
}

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
