import {
  AutoMovieGeometryMath,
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
        const length = AutoMovieGeometryMath.hypot(1, at);
        const cube = length * length * length;
        return {
          direction: { x: 1 / length, y: at / length, z: 0 },
          change: { x: -at / cube, y: 1 / cube, z: 0 },
        };
      },
      bounds: (): Bounds => {
        // Over [0,width] the derivatives of (1,t,0)/sqrt(1+t^2) are at most 1, 1+2t,
        // 3+6t and 9+24t before width scaling.
        const t = width;
        const w2 = width * width;
        return [
          1,
          width,
          w2 * (1 + 2 * t),
          w2 * width * 4,
          w2 * w2 * 16,
        ];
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
            direction: { x: AutoMovieGeometryMath.sin(theta), y: 0, z: AutoMovieGeometryMath.cos(theta) },
            change: {
              x: rate * AutoMovieGeometryMath.cos(theta),
              y: 0,
              z: -rate * AutoMovieGeometryMath.sin(theta),
            },
          };
        },
        bounds: (from: number, to: number): Bounds => {
          const rate = 0.02 * ((to - from) / width);
          return [
            1,
            rate,
            rate * rate,
            AutoMovieGeometryMath.pow(rate, 3),
            AutoMovieGeometryMath.pow(rate, 4),
          ];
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
    for (const [label, one] of [["short", short], ["long", long]] as const)
      assert.ok(
        one.findings.some((finding) => finding.kind === "range" && finding.expected.includes("attitudes")),
        `${label} interval lacks the attitude range finding`,
      );
    assert.deepEqual(short.findings.map((one) => one.kind), long.findings.map((one) => one.kind));
    assert.equal(short.knots, long.knots);
  });

  test("rejects a signed negative-domain interval and certifies a positive varying control", (): void => {
    const up: IUpright = {
      read: () => ({ direction: { x: -1, y: 0, z: 0 }, change: { x: 0, y: 0, z: 0 } }),
      bounds: (): Bounds => [1, 0, 0, 0, 0],
    };
    const run = (coefficients: readonly number[], backward: boolean) => {
      const findings: StagedFinding[] = [];
      const turned = acceptStaged(turnAlong(
        wayOf([0, 1], coefficients),
        attitude,
        start,
        { backward: () => backward, up },
        0.1,
        findings,
      ));
      return { findings, turned };
    };
    const range = (findings: readonly StagedFinding[]): boolean =>
      findings.some((finding) => finding.kind === "range" && finding.expected.includes("attitudes"));
    const negativeForward = run([0, 1, 0, 0, 0, 0, 0, 0, 0, -1e-8, 1e-8, 0], true);
    const negativeBackward = run([0, -1, 0, 0, 0, 0, 0, 0, 0, 1e-8, -1e-8, 0], false);
    assert.ok(range(negativeForward.findings), "backward negative-domain interval was certified");
    assert.ok(range(negativeBackward.findings), "forward negative-domain interval was certified");
    const positiveForward = run([0, -1, 0, 0, 0, 0, 0, 0, 0, 1e-8, 0.5e-8, 0], false);
    const positiveBackward = run([0, 1, 0, 0, 0, 0, 0, 0, 0, -1e-8, -0.5e-8, 0], true);
    assert.ok(!range(positiveForward.findings), "positive-domain forward control failed");
    assert.ok(!range(positiveBackward.findings), "positive-domain backward control failed");
  });

  test("reports an undecided near-antipodal heading without a carried bound", (): void => {
    const ahead: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({ x: 1e-4, y: 0, z: -1 });
    const up: IUpright = {
      read: () => ({ direction: ahead, change: { x: 0, y: 0, z: 0 } }),
      bounds: (): Bounds => [1, 0, 0, 0, 0],
    };
    const run = (coefficients: readonly number[], backward: boolean) => {
      const findings: StagedFinding[] = [];
      const turned = acceptStaged(turnAlong(
        wayOf([0, 1e-8], coefficients),
        attitude,
        start,
        { backward: () => backward, up },
        0.1,
        findings,
      ));
      return { findings, knots: turned.times.length, turned };
    };
    const forward = run([0, 1e-4, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0], false);
    const backward = run([0, -1e-4, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0], true);
    for (const { findings, knots } of [forward, backward]) {
      assert.ok(
        findings.some((finding) => finding.kind === "range" && finding.expected.includes("attitudes")),
        "near-antipodal heading lacks the attitude range finding",
      );
      assert.ok(knots > 2, `near-antipodal heading was not subdivided: ${knots}`);
    }
    assert.deepEqual(forward.findings.map((one) => one.kind), backward.findings.map((one) => one.kind));
    assert.equal(forward.knots, backward.knots);
    const upright: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const left: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.cross(upright, ahead),
    );
    const expected = AutoMovieGeometryMath.quaternionFromBasis(left, upright, ahead);
    const expectedValues: readonly number[] = [expected.x, expected.y, expected.z, expected.w];
    const rounding: number = 64 * Number.EPSILON;
    for (const turned of [forward.turned, backward.turned]) {
      const pieces: number = turned.times.length - 1;
      for (let piece: number = 0; piece < pieces; ++piece) {
        for (let component: number = 0; component < 4; ++component) {
          const offset: number = 16 * piece + 4 * component;
          assert.ok(
            Math.abs(turned.coefficients[offset]! - expectedValues[component]!) <= rounding,
            `piece ${piece} component ${component} is ${turned.coefficients[offset]!}`,
          );
          for (let order: number = 1; order < 4; ++order)
            assert.ok(
              Math.abs(turned.coefficients[offset + order]!) <= rounding,
              `piece ${piece} component ${component} order ${order} is ${turned.coefficients[offset + order]!}`,
            );
        }
      }
      const from: number = turned.times[0]!;
      const to: number = turned.times.at(-1)!;
      for (let index: number = 0; index <= 16; ++index) {
        const at: number = from + (to - from) * (index / 16);
        const value: readonly number[] = evaluateStagedCurve(turned, at, 0);
        for (let component: number = 0; component < 4; ++component)
          assert.ok(
            Math.abs(value[component]! - expectedValues[component]!) <= rounding,
            `sample ${at} component ${component} is ${value[component]!}`,
          );
      }
    }
  });

  test("certifies terminal and paired simple rests in both forward and backward representations", (): void => {
    const up: IUpright = {
      read: () => ({ direction: { x: 0, y: 0, z: 1 }, change: { x: 0, y: 0, z: 0 } }),
      bounds: (): Bounds => [1, 0, 0, 0, 0],
    };
    const run = (coefficients: readonly number[], backward: boolean) => {
      const findings: StagedFinding[] = [];
      const turned = acceptStaged(turnAlong(
        wayOf([0, 1], coefficients),
        attitude,
        start,
        { backward: () => backward, up },
        0.1,
        findings,
      ));
      assert.deepEqual(findings.map((one) => one.kind), []);
      assert.deepEqual(evaluateStagedCurve(turned, 0.5, 0), [0, 0, 0, 1]);
      return turned;
    };
    // Terminal simple rest: speed 1-t along +Z, and its backward representation t-1.
    run([0, 0, 0, 0, 0, 0, 0, 0, 0, 1, -0.5, 0], false);
    run([0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0.5, 0], true);
    // Simple rests at both ends: speed t(1-t) along +Z, and its backward representation.
    run([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, -1 / 3], false);
    run([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -0.5, 1 / 3], true);
  });
});
