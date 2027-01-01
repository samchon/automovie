import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { Bounds } from "../path-playing/Bounds";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { IUpright } from "./IUpright";
import { turnAlong } from "./turnAlong";

const near = (one: number, other: number, message: string): void =>
  assert.ok(Math.abs(one - other) < 1e-7, `${message}: ${one} is not ${other}`);

const wayOf = (times: readonly number[], coefficients: readonly number[]): IAutoMovieStagedCurve =>
  ({
    kind: "place",
    width: 3,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(coefficients),
  }) as IAutoMovieStagedCurve;

const start: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const attitude = { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } as const;

describe("Turning along an aligned up direction", () => {
  test("uses the carried rotation rate including its twist", (): void => {
    const width = 1e-8;
    // Constant +X at t=0, turning toward +Y.
    const way = wayOf([0, width], [0, 1, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0]);
    const up: IUpright = {
      read: (at: number) => {
        const length = Math.hypot(1, at);
        return {
          direction: { x: 1 / length, y: at / length, z: 0 },
          change: { x: -at / length ** 3, y: 1 / length ** 3, z: 0 },
        };
      },
      bounds: (): Bounds => [1, 1e-7, 1e-7, 0, 0],
    };
    const findings: StagedFinding[] = [];
    const turned = acceptStaged(turnAlong(
      way,
      attitude,
      start,
      { backward: () => false, up },
      0.1,
      findings,
    ));
    const value = evaluateStagedCurve(turned, 0, 0);
    const rate = evaluateStagedCurve(turned, 0, 1);
    const q: IAutoMovieQuaternion = { x: value[0]!, y: value[1]!, z: value[2]!, w: value[3]! };
    const dq: IAutoMovieQuaternion = { x: rate[0]!, y: rate[1]!, z: rate[2]!, w: rate[3]! };
    const spin = AutoMovieGeometryQuaternion.multiply(dq, AutoMovieGeometryQuaternion.inverse(q));
    const omega: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(spin, 2);
    const upright = AutoMovieGeometryQuaternion.rotateVector(q, { x: 0, y: 1, z: 0 });
    const uprightRate = AutoMovieGeometryVector3.cross(omega, upright);
    near(upright.x, 0, "upright x");
    near(upright.y, 1, "upright y");
    near(upright.z, 0, "upright z");
    near(uprightRate.x, -1, "upright rate x");
    near(uprightRate.y, 0, "upright rate y");
    near(uprightRate.z, -1, "upright rate z");
  });

  test("keeps the interval proof under reparameterization of a short varying normal", (): void => {
    const run = (width: number) => {
      const way = wayOf([0, width], [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0]);
      const up: IUpright = {
        read: (at: number) => {
          const theta = -0.01 + 0.02 * (at / width);
          const rate = 0.02 / width;
          return {
            direction: { x: Math.sin(theta), y: 0, z: Math.cos(theta) },
            change: { x: rate * Math.cos(theta), y: 0, z: -rate * Math.sin(theta) },
          };
        },
        bounds: (from: number, to: number): Bounds => {
          const rate = 0.02 * ((to - from) / width);
          return [1, rate * 1.001, rate * rate, 0, 0];
        },
      };
      const findings: StagedFinding[] = [];
      const turned = acceptStaged(turnAlong(
        way,
        attitude,
        start,
        { backward: () => false, up },
        0.1,
        findings,
      ));
      return { findings, knots: turned.times.length };
    };
    const short = run(1e-5);
    const long = run(1);
    assert.ok(short.knots > 2, `short interval was not refined: ${short.knots}`);
    assert.deepEqual(short.findings.map((one) => one.kind), long.findings.map((one) => one.kind));
    assert.equal(short.knots, long.knots);
  });

  test("reports an undecided near-antipodal heading without a carried bound", (): void => {
    const way = wayOf([0, 1e-8], [0, 1e-4, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0]);
    const ahead: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: 1e-4, y: 0, z: -1 });
    const up: IUpright = {
      read: () => ({ direction: ahead, change: { x: 0, y: 0, z: 0 } }),
      bounds: (): Bounds => [1, 0, 0, 0, 0],
    };
    const findings: StagedFinding[] = [];
    const turned = acceptStaged(turnAlong(
      way,
      attitude,
      start,
      { backward: () => false, up },
      0.1,
      findings,
    ));
    assert.ok(findings.length > 0, "near-antipodal aligned heading has no finding");
    assert.ok(turned.times.length > 2, "near-antipodal aligned heading was not subdivided");
    assert.ok(turned.coefficients.every(Number.isFinite));
  });
});
