import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import type { ISolidJoinComposeScope } from "./ISolidJoinComposeScope";
import type { ISolidSurfaceJet1 } from "./ISolidSurfaceJet1";
import { SOLID_JOIN_CLAMP_LEAST } from "./SOLID_JOIN_CLAMP_LEAST";
import { SOLID_JOIN_CLAMP_SHRINK } from "./SOLID_JOIN_CLAMP_SHRINK";
import { solidJoinClampCreate } from "./solidJoinClampCreate";
import { solidJoinCompose } from "./solidJoinCompose";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidJoinWidthLaw } from "../../geometry/solid/IAutoMovieSolidJoinWidthLaw";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const n: number = 32;
const start: number = 0.25;
const plane: IAutoMovieSolidSurface = {
  name: "plane",
  orientation: 1,
  jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: { p: [u, v, 0], u: [1, 0, 0], v: [0, 1, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] } }),
};
const point = (t: number): IAutoMovieSolidIntersection.IPoint => ({
  t, s: 0, phi: t, face: 0, y: 0, theta: 0,
  point: [0, 0, 0], tangent: [1, 0, 0], second: [0, 0, 0],
  rate: [0, 1, 0, 0], rate2: [0, 0, 0, 0], angle: Math.PI / 2,
});
/* A traced curve of n points at uniform phase from `start`. */
const curve: IAutoMovieSolidIntersection.ICurve = {
  part: "plane",
  host: "plane",
  parameter: { kind: "phase" },
  points: Array.from({ length: n }, (_: unknown, k: number): IAutoMovieSolidIntersection.IPoint => point(start + (2 * Math.PI * k) / n)),
  winding: 1,
  partWinding: 1,
  at: (): null => null,
};
const join: IAutoMovieSolidJoin.IJoin = {
  curve,
  keep: "outside",
  continuity: "G2",
  rail: () => ({ success: true, value: null }),
  explain: (): null => null,
  column: () => ({ success: true, value: null }),
  loop: () => ({ success: true, value: null }),
  widths: (): IAutoMovieSolidJoin.IJoinWidthsResult => ({ host: 0, part: null }),
};
const input = (part: IAutoMovieSolidJoin.IPartWidth): IAutoMovieSolidJoin.IInput => ({
  part: plane,
  host: { type: "surface", surface: plane },
  seed: { s: 0, phi: 0, y: 0, theta: 0 },
  count: n,
  tolerance: 1e-9,
  grazing: 0.01,
  curve,
  width: { part, host: (): number => 3 },
  clamp: true,
});

/* A compose that answers each call from `answers` in turn (the last repeats) and records its inputs. */
function recorder(answers: IAutoMovieSolidJoin.IResult[]): {
  calls: IAutoMovieSolidJoin.IInput[];
  compose: (input: IAutoMovieSolidJoin.IInput) => IAutoMovieSolidJoin.IResult;
} {
  const calls: IAutoMovieSolidJoin.IInput[] = [];
  return {
    calls,
    compose: (given: IAutoMovieSolidJoin.IInput): IAutoMovieSolidJoin.IResult => {
      calls.push(given);
      return answers[Math.min(calls.length, answers.length) - 1]!;
    },
  };
}

describe("solidJoinClampCreate", () => {
  test("composes the input once, unchanged, when the part width is a station", () => {
    const given: IAutoMovieSolidJoin.IInput = input({ type: "station", station: 1 });
    const done: IAutoMovieSolidJoin.IResult = { join, diagnostics: [] };
    const { calls, compose } = recorder([done]);
    assert.equal(solidJoinClampCreate(given, compose), done);
    assert.equal(calls.length, 1);
    assert.equal(calls[0], given);
  });

  test("returns the first join, and a refusal that names no faulty point, without clamping", () => {
    const done: IAutoMovieSolidJoin.IResult = { join, diagnostics: [] };
    const first = recorder([done]);
    assert.equal(solidJoinClampCreate(input({ type: "sampled", width: (): number => 2 }), first.compose), done);
    assert.equal(first.calls.length, 1);
    assert.equal(first.calls[0]!.curve, curve);
    const refused: IAutoMovieSolidJoin.IResult = { join: null, faults: [], diagnostics: [] };
    const second = recorder([refused]);
    assert.equal(solidJoinClampCreate(input({ type: "sampled", width: (): number => 2 }), second.compose), refused);
    assert.equal(second.calls.length, 1);
  });

  test("shrinks both widths and the lean around a faulty point by a raised cosine", () => {
    const done: IAutoMovieSolidJoin.IResult = { join, diagnostics: [] };
    const { calls, compose } = recorder([{ join: null, faults: [0], diagnostics: [] }, done]);
    assert.equal(solidJoinClampCreate(input({ type: "sampled", width: (): number => 2 }), compose), done);
    assert.equal(calls.length, 2);
    const width: IAutoMovieSolidJoin.IInputWidth = calls[1]!.width;
    const sampled = width.part as IAutoMovieSolidJoinWidthLaw;
    assert.equal(sampled.type, "sampled");
    // n / 16 = 2 points to either side, weighted (1 + cos(pi k / 3)) / 2; the interpolating spline meets each knot.
    for (const [k, weight] of [
      [0, 1],
      [1, 0.75],
      [-1, 0.75],
      [2, 0.25],
      [-2, 0.25],
      [16, 0],
    ] satisfies [number, number][]) {
      const t: number = curve.points[(k + n) % n]!.t;
      const factor: number = 1 - (1 - SOLID_JOIN_CLAMP_SHRINK) * weight;
      assert(Math.abs(width.lean!(t) - factor) < 1e-6, `lean at ${k}`);
      assert(Math.abs(sampled.width(t) - 2 * factor) < 2e-6, `part at ${k}`);
      assert(Math.abs(width.host(t) - 3 * factor) < 3e-6, `host at ${k}`);
    }
  });

  test("stops before a factor falls below the least", () => {
    const failing: IAutoMovieSolidJoin.IResult = { join: null, faults: [0], diagnostics: [] };
    const { calls, compose } = recorder([failing]);
    assert.equal(solidJoinClampCreate(input({ type: "sampled", width: (): number => 2 }), compose), failing);
    // The fault's factor is SHRINK^s after s shrinkings; the s-th that crosses LEAST is not composed.
    let s: number = 1;
    while (SOLID_JOIN_CLAMP_SHRINK ** s >= SOLID_JOIN_CLAMP_LEAST) s++;
    assert.equal(calls.length, s);
  });

  test("reuses contact-point toward and D1 surface reads across clamp retries in solidJoinCompose", (): void => {
    // Part cylinder along Y (r = 2, domain u in [-4, 4]) meeting host plane y = 0.
    const makeCylinder = (
      onJet1: (u: number, v: number) => void,
    ): IAutoMovieSolidSurface => {
      const surface: IAutoMovieSolidSurface = {
        name: "cyl",
        orientation: 1,
        period: 2 * Math.PI,
        domain: [-4, 4],
        jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
          const c: number = Math.cos(v);
          const s: number = Math.sin(v);
          return {
            success: true,
            value: {
              p: [2 * c, u, 2 * s],
              u: [0, 1, 0],
              v: [-2 * s, 0, 2 * c],
              uu: [0, 0, 0],
              uv: [0, 0, 0],
              vv: [-2 * c, 0, -2 * s],
            },
          };
        },
        jet1: (
          u: number,
          v: number,
        ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
          onJet1(u, v);
          const c: number = Math.cos(v);
          const s: number = Math.sin(v);
          return {
            success: true,
            value: {
              p: [2 * c, u, 2 * s],
              u: [0, 1, 0],
              v: [-2 * s, 0, 2 * c],
            },
          };
        },
      };
      return surface;
    };
    const makePlane = (
      onJet1: (u: number, v: number) => void,
    ): IAutoMovieSolidSurface => {
      const surface: IAutoMovieSolidSurface = {
        name: "floor",
        orientation: 1,
        jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
          success: true,
          value: {
            p: [u, 0, v],
            u: [1, 0, 0],
            v: [0, 0, 1],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, 0, 0],
          },
        }),
        jet1: (
          u: number,
          v: number,
        ): IAutoMovieResult<ISolidSurfaceJet1, IAutoMovieGeometryError, null> => {
          onJet1(u, v);
          return {
            success: true,
            value: {
              p: [u, 0, v],
              u: [1, 0, 0],
              v: [0, 0, 1],
            },
          };
        },
      };
      return surface;
    };

    const count: number = 16;
    const makePt = (t: number): IAutoMovieSolidIntersection.IPoint => {
      const c: number = Math.cos(t);
      const s: number = Math.sin(t);
      return {
        t,
        s: 0,
        phi: t,
        face: 0,
        y: 2 * c,
        theta: 2 * s,
        point: [2 * c, 0, 2 * s],
        tangent: [-2 * s, 0, 2 * c],
        second: [-2 * c, 0, -2 * s],
        rate: [0, 1, -2 * s, 2 * c],
        rate2: [0, 0, -2 * c, -2 * s],
        angle: Math.PI / 2,
      };
    };
    const ringCurve: IAutoMovieSolidIntersection.ICurve = {
      part: "cyl",
      host: "floor",
      parameter: { kind: "phase" },
      points: Array.from(
        { length: count },
        (_: unknown, k: number): IAutoMovieSolidIntersection.IPoint =>
          makePt((2 * Math.PI * k) / count),
      ),
      winding: 0,
      partWinding: 1,
      at: (t: number): IAutoMovieSolidIntersection.IPoint => makePt(t),
    };

    let towardCalls: number = 0;
    let contactPartJet1Calls: number = 0;
    let contactHostJet1Calls: number = 0;
    const cyl: IAutoMovieSolidSurface = makeCylinder((u: number): void => {
      if (u === 0) ++contactPartJet1Calls;
    });
    const floor: IAutoMovieSolidSurface = makePlane(
      (u: number, v: number): void => {
        if (Math.abs(Math.hypot(u, v) - 2) < 1e-12) ++contactHostJet1Calls;
      },
    );

    let stepCalls: number = 0;
    let hostWidth: number = 0.4;
    const result: IAutoMovieSolidJoin.IResult = solidJoinClampCreate(
      {
        part: cyl,
        host: { type: "surface", surface: floor },
        seed: { s: 0, phi: 0, y: 2, theta: 0 },
        count,
        tolerance: 1e-9,
        grazing: 0.01,
        curve: ringCurve,
        width: { part: { type: "sampled", width: (): number => 0.4 }, host: (): number => hostWidth },
        clamp: true,
        toward: (
          p: IAutoMovieSolidIntersection.IPoint,
        ): IAutoMovieResult<
          { part: AutoMovieVector3Tuple; host: AutoMovieVector3Tuple } | null,
          IAutoMovieGeometryError,
          null
        > => {
          ++towardCalls;
          return {
            success: true,
            value: {
              part: [0, 1, 0],
              host: [Math.cos(p.phi), 0, Math.sin(p.phi)],
            },
          };
        },
      },
      (
        given: IAutoMovieSolidJoin.IInput,
        activeScope: ISolidJoinComposeScope,
      ): IAutoMovieSolidJoin.IResult => {
        ++stepCalls;
        const composed: IAutoMovieSolidJoin.IResult = solidJoinCompose(
          given,
          "outside",
          false,
          undefined,
          undefined,
          "merge",
          activeScope,
        );
        if (stepCalls === 1) {
          // Repeat the solve under the same callback identities. The host
          // width can change even when its function has not.
          const t: number = ringCurve.points[0]!.t;
          const initial = activeScope.columns.get(t)?.value;
          assert.ok(initial);
          function repeat(): IAutoMovieSolidJoin.IColumn {
            activeScope.columns.clear();
            const next = solidJoinCompose(
              given, "outside", false, undefined, undefined, "merge", activeScope,
            );
            assert.ok(next.join);
            const column = activeScope.columns.get(t)?.value;
            assert.ok(column);
            return column;
          }
          const same = repeat();
          assert.equal(same.start, initial.start);
          assert.equal(same.end, initial.end);
          hostWidth = 0.5;
          const changed = repeat();
          assert.notDeepEqual(changed.start.point, initial.start.point);
          assert.notDeepEqual(changed.end.first, initial.end.first);
          hostWidth = 0.4;
          return { join: null, faults: [0], diagnostics: composed.diagnostics };
        }
        return composed;
      },
    );

    assert.ok(result.join !== null);
    assert.equal(stepCalls, 2);
    // 16 grid columns + 32 normal-check neighbour parameters = 48 unique t values.
    // Second clamp step must reuse cached toward + contact D1 reads with 0 repeat calls.
    assert.equal(towardCalls, 3 * count);
    assert.equal(contactPartJet1Calls, 3 * count);
    assert.equal(contactHostJet1Calls, 3 * count);

    // Caller mutation on returned column and explain results must not corrupt subsequent reads.
    const t0: number = ringCurve.points[0]!.t;
    const firstCol: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> =
      result.join.column(t0);
    assert.ok(firstCol.success && firstCol.value !== null);
    const savedHostX: number = firstCol.value.rail.host[0];
    firstCol.value.rail.host[0] = 9999;
    const secondCol: ReturnType<IAutoMovieSolidJoin.IJoin["column"]> =
      result.join.column(t0);
    assert.ok(secondCol.success && secondCol.value !== null);
    assert.equal(secondCol.value.rail.host[0], savedHostX);

    const firstExp: ReturnType<IAutoMovieSolidJoin.IJoin["explain"]> =
      result.join.explain(t0);
    assert.ok(firstExp !== null && firstExp.rail !== null);
    firstExp.rail.host[0] = -9999;
    const secondExp: ReturnType<IAutoMovieSolidJoin.IJoin["explain"]> =
      result.join.explain(t0);
    assert.ok(secondExp !== null && secondExp.rail !== null);
    assert.equal(secondExp.rail.host[0], savedHostX);

    // Reusing an active scope with a changed toward callback must invalidate towardSides and contacts.
    const sharedScope: ISolidJoinComposeScope = {
      active: true,
      curvePoints: new Map(),
      columns: new Map(),
      towardSides: new Map(),
      contacts: new Map(),
    };
    let towardACalls: number = 0;
    let towardBCalls: number = 0;
    const towardA = (
      p: IAutoMovieSolidIntersection.IPoint,
    ): IAutoMovieResult<
      { part: AutoMovieVector3Tuple; host: AutoMovieVector3Tuple } | null,
      IAutoMovieGeometryError,
      null
    > => {
      ++towardACalls;
      return {
        success: true,
        value: {
          part: [0, 1, 0],
          host: [Math.cos(p.phi), 0, Math.sin(p.phi)],
        },
      };
    };
    const towardB = (
      p: IAutoMovieSolidIntersection.IPoint,
    ): IAutoMovieResult<
      { part: AutoMovieVector3Tuple; host: AutoMovieVector3Tuple } | null,
      IAutoMovieGeometryError,
      null
    > => {
      ++towardBCalls;
      return {
        success: true,
        value: {
          part: [0, 1, 0],
          host: [Math.cos(p.phi), 0, Math.sin(p.phi)],
        },
      };
    };
    const resA: IAutoMovieSolidJoin.IResult = solidJoinCompose(
      {
        part: cyl,
        host: { type: "surface", surface: floor },
        seed: { s: 0, phi: 0, y: 2, theta: 0 },
        count,
        tolerance: 1e-9,
        grazing: 0.01,
        curve: ringCurve,
        width: { part: { type: "sampled", width: (): number => 0.4 }, host: (): number => 0.4 },
        clamp: false,
        toward: towardA,
      },
      "outside",
      false,
      undefined,
      undefined,
      "merge",
      sharedScope,
    );
    assert.ok(resA.join !== null);
    assert.equal(towardACalls, 3 * count);
    const resB: IAutoMovieSolidJoin.IResult = solidJoinCompose(
      {
        part: cyl,
        host: { type: "surface", surface: floor },
        seed: { s: 0, phi: 0, y: 2, theta: 0 },
        count,
        tolerance: 1e-9,
        grazing: 0.01,
        curve: ringCurve,
        width: { part: { type: "sampled", width: (): number => 0.4 }, host: (): number => 0.4 },
        clamp: false,
        toward: towardB,
      },
      "outside",
      false,
      undefined,
      undefined,
      "merge",
      sharedScope,
    );
    assert.ok(resB.join !== null);
    assert.equal(towardBCalls, 3 * count);
  });
});
