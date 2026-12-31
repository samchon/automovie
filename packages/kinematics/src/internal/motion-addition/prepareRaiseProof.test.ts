import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "../test/drawChain";
import { placePart } from "../test/placePart";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { prepareRaiseProof } from "./prepareRaiseProof";

describe("A raised movement between its solved seconds", (): void => {
  const LIFE = { start: 0, end: 4 };
  const BLEND = (second: number): number => (second / LIFE.end) ** 2 * (3 - (2 * second) / LIFE.end);
  const radians = (degrees: number): number => (degrees * Math.PI) / 180;

  /** One cubic from rest to rest. */
  const ease = (kind: IAutoMovieStagedCurve["kind"], from: readonly number[], to: readonly number[]): IAutoMovieStagedCurve => {
    const coefficients = new Float64Array(4 * from.length);
    from.forEach((value, index) =>
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * index, LIFE.end, value, 0, to[index]!, 0));
    return { kind, width: from.length as IAutoMovieStagedCurve["width"], times: Float64Array.of(LIFE.start, LIFE.end), coefficients };
  };

  /**
   * A root turns about the axis of its first joint, and the joint turns back. Both are cubics of the same shape, one of four
   * numbers and one of degrees. So the held link keeps its attitude at both ends and in the middle, and not between them.
   */
  const turnBack = (degrees: number) => {
    const { staging, seconds, pose, numbers } = stateBodies({
      bodies: [{ rig: drawChain("chain", [{ length: 0.3 }, { length: 0.3 }]) }],
      statements: [{
        type: "addition", id: "sways", ramp: 0, law: { type: "wave", period: LIFE.end, sines: [{ amplitude: 1, phase: 0 }] },
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        on: [{ type: "frame", frame: onBody("chain", "tip"), in: { type: "world" }, move: { x: 0, y: 1, z: 0 } }],
      }],
      instants: { start: LIFE.start, last: LIFE.end },
    });
    const base: IAutoMovieResolvedPieces = {
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [null, null], still: new Float64Array(2),
    };
    const half: number = radians(degrees) / 2;
    const joined: IAutoMovieResolvedPieces = {
      ...base,
      attitude: ease("attitude", [0, 0, 0, 1], [Math.sin(half), 0, 0, Math.cos(half)]),
      coordinates: [ease("scalar", [0], [-degrees]), null],
    };
    const { position, rotation } = placePart(staging, pose, "chain", "tip");
    const still = { x: 0, y: 0, z: 0 };
    const part: Parameters<typeof prepareRaiseProof>[1] = {
      moved: () => [{
        statement: numbers.get("sways")!, target: 0, shift: true, turn: false, at: { position, rotation }, velocity: { linear: still, angular: still },
      }],
      bounds: { knots: [], rates: () => [{ place: Float64Array.of(1, 0, 0, 0, 0), turn: Float64Array.of(1, 0, 0, 0, 0) }] },
    };
    const held: AutoMovieKinematicsMotionAddition.IRaising["held"] = [{ body: 0, link: 1, interval: LIFE }];
    /** Degrees by which the held link is turned, from the four numbers and the joint. */
    const missAt = (second: number): number => {
      const blend: number = BLEND(second);
      const root: number = 2 * Math.atan2(blend * Math.sin(half), 1 - blend + blend * Math.cos(half));
      return Math.abs((root * 180) / Math.PI - blend * degrees);
    };
    return {
      check: (change: (input: typeof part) => typeof part) =>
        prepareRaiseProof({ staging, seconds }, change(part), [], LIFE, [base])([joined], () => false),
      staging, missAt, statement: numbers.get("sways")!,
      open: prepareRaiseProof({ staging, seconds }, part, held, LIFE, [base])([joined], () => true),
      asked: prepareRaiseProof({ staging, seconds }, part, [], LIFE, [base])([joined], () => false),
      nobody: prepareRaiseProof({ staging, seconds }, part, [], LIFE, [base])([joined], () => true),
    };
  };

  test("a raised frame without rates returns an actual off-grid miss for a new solve", () => {
    const { check, staging } = turnBack(0);
    const shift = (second: number) => 0.1 * Math.sin(8 * Math.PI * second);
    const open = check((part) => ({
      bounds: { knots: [], rates: () => [null] },
      moved: (second, side) => part.moved(second, side).map((one) => ({
        ...one,
        at: { ...one.at, position: { ...one.at.position, x: one.at.position.x + shift(second) } },
        velocity: null,
      })),
    }));
    assert.equal(open.length, 1);
    const { worst, share } = open[0]!;
    assert.ok(worst > LIFE.start && worst < LIFE.end && share > 1);
    assert.ok(Math.abs(share * staging.staging.tolerance.distance - Math.abs(shift(worst))) < 1e-12);
  });

  test("travel can cover a target without endpoint velocities but cannot hide its excursion", () => {
    const { check } = turnBack(0);
    const move = (height: number) => check((part) => ({
      bounds: { knots: [], rates: () => [{
        place: Float64Array.of(10, height * LIFE.end, 2 * height, 0, 0),
        turn: Float64Array.of(1, 0, 0, 0, 0),
      }] },
      moved: (second, side) => part.moved(second, side).map((one) => ({
        ...one, velocity: null,
        at: { ...one.at, position: {
          ...one.at.position, x: one.at.position.x + height * second * (LIFE.end - second),
        } },
      })),
    }));
    assert.deepEqual(move(0), []);
    assert.ok(move(0.1).some(({ share }) => share > 1));
  });

  test("a midpoint and jerk certify a target without endpoint velocities", () => {
    const { check, staging } = turnBack(0);
    const limit = staging.staging.tolerance.distance;
    for (const height of [limit / 2, 2 * limit]) {
      const reads: number[] = [];
      const open = check((part) => ({
        bounds: { knots: [], rates: () => [{
          place: Float64Array.of(10, 100, 100, 0, Infinity), turn: Float64Array.of(1, 0, 0, 0, 0),
        }] },
        moved: (second, side) => {
          reads.push(second);
          const x = height * second * (4 - second) / 4;
          return part.moved(second, side).map((one) => ({
            ...one, velocity: null,
            at: { ...one.at, position: { ...one.at.position, x: one.at.position.x + x } },
          }));
        },
      }));
      if (height < limit) {
        assert.deepEqual(open, []);
        assert.deepEqual(reads.filter((t) => t > 0 && t < 4), [2]);
      } else assert.ok(open.some(({ share, worst }) => share > 1 && worst === 2));
    }
  });

  test("the error through three places covers a lift before a split for endpoint drift", () => {
    const { check, staging } = turnBack(0);
    const limit = staging.staging.tolerance.distance;
    const height = limit * 0.7;
    const inside: number[] = [];
    const open = check((part) => ({
      bounds: { knots: [], rates: () => [{
        place: Float64Array.of(10, height, height, 0, Infinity),
        turn: Float64Array.of(1, 0, 0, 0, 0),
      }] },
      moved: (second, side) => {
        if (second > 0 && second < 4) inside.push(second);
        return part.moved(second, side).map((one) => ({
          ...one,
          at: { ...one.at, position: { ...one.at.position, x: one.at.position.x + height * second * (4 - second) / 4 } },
          velocity: { linear: { x: height * (1 - second / 2), y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        }));
      },
    }));
    assert.deepEqual(open, []);
    assert.deepEqual(inside, [2]);
  });

  test("endpoint drifts and jerk bound an addition without a fourth derivative", () => {
    const { check } = turnBack(0);
    const withJerk = (jerk: number) => check((part) => ({
      ...part, bounds: { knots: [], rates: () => [{
        place: Float64Array.of(10, 100, 100, jerk, Infinity),
        turn: Float64Array.of(1, 0, 0, 0, 0),
      }] },
    }));
    assert.deepEqual(withJerk(0), []);
    assert.ok(withJerk(1e6).length > 0);
  });

  test("a raised frame needs a matching target and bounds on both sides", () => {
    const { check } = turnBack(0);
    const speedOnly = (speed: number) => check((part) => ({
      ...part, bounds: { knots: [], rates: () => [{
        place: Float64Array.of(1, speed, Infinity, Infinity, Infinity),
        turn: Float64Array.of(1, 0, Infinity, Infinity, Infinity),
      }] },
    }));
    assert.deepEqual(speedOnly(0), []);
    assert.ok(speedOnly(1e6).length > 0);
    assert.deepEqual(check((part) => ({
      ...part, bounds: { knots: [], rates: () => [{
        place: Float64Array.of(1, 0, 0, Infinity, Infinity), turn: Float64Array.of(1, 0, 0, Infinity, Infinity),
      }] },
    })), []);
    assert.equal(check((part) => ({
      ...part, bounds: { knots: [], rates: () => [] },
    })).length, 1);
    assert.equal(check((part) => ({
      ...part, moved: (second, side) => second === LIFE.start ? [] : part.moved(second, side),
    })).length, 1);
  });

  test.each([1, 5, 20, 40, 60, 90, 170])("a held link behind a root that turns by %d degrees is proved only where it stays", (degrees): void => {
    const { open, missAt, staging } = turnBack(degrees);
    const { angle } = staging.staging.tolerance;
    const samples = Array.from({ length: 4_097 }, (_, index) => (index * LIFE.end) / 4_096);
    for (const second of samples)
      if (missAt(second) > angle) assert.ok(open.some(({ start, end }) => start <= second && second <= end), `${second} s misses by ${missAt(second)} degrees`);
    const greatest: number = Math.max(...samples.map(missAt));
    // A bound may say too much, but not where the link stays within a tenth of what is allowed.
    if (greatest < angle / 10) assert.deepEqual(open, []);
    if (greatest > angle) {
      const worst = open.reduce((most, one) => (one.share > most.share ? one : most));
      assert.ok(Math.abs(worst.share - missAt(worst.worst) / angle) < 1e-3 * worst.share && worst.share > 1);
    }
  });

  test("the ends, the middle and the bound of a turning root decide apart from the addition", (): void => {
    const { missAt, staging, open, asked, nobody, statement } = turnBack(60);
    // The three places at which both cubics agree tell nothing of the quarters.
    for (const second of [0, 2, 4]) assert.ok(missAt(second) < 1e-9);
    assert.ok(missAt(1) > 2 * staging.staging.tolerance.angle);
    assert.ok(open.length > 0 && open.every((one) => one.statement === statement));
    // The place of the tip follows that turn, and what is told already is not asked again.
    assert.ok(asked.length > 0 && asked.every((one) => one.statement === statement));
    assert.deepEqual(nobody, []);
  });
});
