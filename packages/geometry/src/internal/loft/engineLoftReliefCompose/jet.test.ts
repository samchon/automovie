import * as AutoMovieGeometryLoftReliefComposeOperations from "../../../operations/AutoMovieGeometryLoftReliefComposeOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { prepareReliefJet1Station } from "./prepareReliefJet1Station";
import { prepareReliefJetStation } from "./prepareReliefJetStation";
import { prepareReliefPhaseStation } from "./prepareReliefPhaseStation";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";

const jet = AutoMovieGeometryLoftReliefComposeOperations.jet;
const phase = AutoMovieGeometryLoftReliefComposeOperations.phase;
const point = AutoMovieGeometryLoftReliefComposeOperations.point;
const prepareReliefPointStation = AutoMovieGeometryLoftReliefComposeOperations.prepareReliefPointStation;

const bump: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 7,
  columns: 7,
  heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
    index === 24 ? 9 : 0,
  ),
};

/** f_ss and f_tt at the centre knot: knot weight 2/3, second weight -2, su = 1/5, sv = 4. */
const FSS: number = (9 * (-2) * (2 / 3)) / 25;
const FTT: number = 9 * (2 / 3) * (-2) * 16;

function zero(): IAutoMovieLoftSurfaceJet {
  const v = (): AutoMovieVector3Tuple => [0, 0, 0];
  return { p: v(), s: v(), t: v(), ss: v(), st: v(), tt: v() } as IAutoMovieLoftSurfaceJet;
}

function close(actual: readonly number[], expected: readonly number[]): void {
  actual.forEach((value: number, index: number): void =>
    assert.ok(Math.abs(value - expected[index]!) <= 1e-9, `${index}: ${value}`),
  );
}

describe("jet", () => {
  test("captures the station grid once and keeps the first in-window read seekable", () => {
    let reads: number = 0;
    const relief: IAutoMovieLoftRelief = {
      ...bump,
      get rows(): number { ++reads; return 7; },
    };
    const sample = prepareReliefJetStation([relief], 20);
    assert.ok(sample);
    for (const phase of [2, 0.5, 0.25, -1, 0.5]) {
      const expected = zero();
      const actual = zero();
      assert.ok(jet(expected, [bump], 20, phase).success);
      assert.ok(sample(actual, phase).success);
      assert.deepEqual(actual, expected);
    }
    assert.equal(reads, 1);
  });

  test("adds a fixed-axis relief's height jet along the axis", () => {
    const value: IAutoMovieLoftSurfaceJet = zero();
    assert.ok(jet(value, [bump], 20, 0.5).success);
    close(value.p, [4, 0, 0]);
    close(value.s, [0, 0, 0]);
    close(value.t, [0, 0, 0]);
    close(value.ss, [FSS, 0, 0]);
    close(value.st, [0, 0, 0]);
    close(value.tt, [FTT, 0, 0]);
  });

  test("adds the turning direction's phase partials by the product rule", () => {
    // At the centre e = a, e' = b and e'' = -a.
    const value: IAutoMovieLoftSurfaceJet = zero();
    assert.ok(jet(value, [{ ...bump, turn: [0, 0, 1] }], 20, 0.5).success);
    close(value.p, [4, 0, 0]);
    close(value.t, [0, 0, 4]);
    close(value.tt, [FTT - 4, 0, 0]);
  });

  test("adds a constant direction field's heights along its turned axis", () => {
    const angle: number = 0.3;
    const value: IAutoMovieLoftSurfaceJet = zero();
    assert.ok(jet(value, [{ ...bump, turn: [0, 0, 1], bearing: { turn: new Array<number>(49).fill(angle) } }], 20, 0.5).success);
    close(value.p, [4 * Math.cos(angle), 0, 4 * Math.sin(angle)]);
    close(value.ss, [FSS * Math.cos(angle), 0, FSS * Math.sin(angle)]);
  });

  test("skips a relief whose jet vanishes", () => {
    const value: IAutoMovieLoftSurfaceJet = zero();
    assert.ok(jet(value, [bump], 40, 0.5).success);
    assert.deepEqual(value, zero());
  });

  test("prepareReliefJetStation skips inactive stations and matches jet bit-identically", () => {
    const turned: IAutoMovieLoftRelief = {
      ...bump,
      name: "turned",
      turn: [0, 0, 1],
    };
    const fieldBearing: IAutoMovieLoftRelief = {
      ...bump,
      name: "bearing",
      stations: { start: 14, end: 34 },
      turn: [0, 0, 1],
      bearing: {
        turn: Array.from(
          { length: 49 },
          (_: unknown, index: number): number => 0.2 + 0.015 * (index % 7) - 0.01 * Math.floor(index / 7),
        ),
        tilt: Array.from(
          { length: 49 },
          (_: unknown, index: number): number => -0.1 + 0.012 * Math.floor(index / 7) + 0.008 * (index % 7),
        ),
      },
    };
    const shifted: IAutoMovieLoftRelief = {
      ...bump,
      name: "shifted",
      axis: [0, 1, 0],
      shift: Array.from({ length: 49 }, (_: unknown, index: number): number =>
        index === 24 ? 1.25 : 0,
      ),
    };
    const reliefs: readonly IAutoMovieLoftRelief[] = [
      bump,
      turned,
      fieldBearing,
      shifted,
    ];

    assert.equal(prepareReliefJetStation([], 20), null);
    assert.equal(prepareReliefJetStation(reliefs, 10), null);
    assert.equal(prepareReliefJetStation(reliefs, 34), null);
    assert.equal(prepareReliefJetStation(reliefs, 50), null);

    for (const station of [12, 20, 26, 31]) {
      const apply: ReturnType<typeof prepareReliefJetStation> =
        prepareReliefJetStation(reliefs, station);
      const apply1: ReturnType<typeof prepareReliefJet1Station> =
        prepareReliefJet1Station(reliefs, station);
      assert.ok(apply !== null);
      assert.ok(apply1 !== null);
      for (const phase of [-0.25, 0.0, 0.35, 0.5, 0.8, 1.5]) {
        const preparedTarget: IAutoMovieLoftSurfaceJet = zero();
        const prepared1Target: {
          p: AutoMovieVector3Tuple;
          s: AutoMovieVector3Tuple;
          t: AutoMovieVector3Tuple;
        } = { p: [0, 0, 0], s: [0, 0, 0], t: [0, 0, 0] };
        const directTarget: IAutoMovieLoftSurfaceJet = zero();
        const preparedResult: IAutoMovieResult<null, IAutoMovieGeometryError> =
          apply(preparedTarget, phase);
        const prepared1Result: IAutoMovieResult<null, IAutoMovieGeometryError> =
          apply1(prepared1Target, phase);
        const directResult: IAutoMovieResult<null, IAutoMovieGeometryError> =
          jet(directTarget, reliefs, station, phase);
        assert.equal(preparedResult.success, directResult.success);
        assert.equal(prepared1Result.success, directResult.success);
        for (const key of ["p", "s", "t", "ss", "st", "tt"] as const)
          for (let k: number = 0; k < 3; ++k)
            assert.ok(
              Object.is(preparedTarget[key][k], directTarget[key][k]),
              `${key}[${k}]`,
            );
        for (const key of ["p", "s", "t"] as const)
          for (let k: number = 0; k < 3; ++k)
            assert.ok(
              Object.is(prepared1Target[key][k], directTarget[key][k]),
              `jet1.${key}[${k}]`,
            );
      }
    }
  });

  test("prepareReliefJet1Station preserves second-order refusal and signed zeros when h0..h2 vanish but h_st != 0", (): void => {
    // 5x5 checkerboard at zero-based rows/columns (1,3): at s=t=1,
    // h = h_s = h_t = h_ss = h_tt = 0 while h_st = 1.
    const heights: number[] = new Array<number>(25).fill(0);
    heights[1 * 5 + 1] = 1;
    heights[1 * 5 + 3] = -1;
    heights[3 * 5 + 1] = -1;
    heights[3 * 5 + 3] = 1;
    const baseChecker: IAutoMovieLoftRelief = {
      name: "checker",
      stations: { start: 0, end: 2 },
      phases: { start: 0, end: 2 },
      axis: [1, 0, 0],
      rows: 5,
      columns: 5,
      heights,
      bearing: {
        turn: new Array<number>(25).fill(0),
      },
    };

    // Case 1: declared bearing missing relief.turn must refuse identically to full jet.
    const applyMissingTurn: ReturnType<typeof prepareReliefJet1Station> =
      prepareReliefJet1Station([baseChecker], 1);
    assert.ok(applyMissingTurn !== null);
    const directMissingTarget: IAutoMovieLoftSurfaceJet = zero();
    const directMissing: IAutoMovieResult<null, IAutoMovieGeometryError> = jet(
      directMissingTarget,
      [baseChecker],
      1,
      1,
    );
    const jet1MissingTarget: {
      p: AutoMovieVector3Tuple;
      s: AutoMovieVector3Tuple;
      t: AutoMovieVector3Tuple;
    } = { p: [0, 0, 0], s: [0, 0, 0], t: [0, 0, 0] };
    const jet1Missing: IAutoMovieResult<null, IAutoMovieGeometryError> =
      applyMissingTurn(jet1MissingTarget, 1);
    assert.equal(directMissing.success, false);
    assert.equal(jet1Missing.success, false);
    if (!directMissing.success && !jet1Missing.success) {
      assert.equal(jet1Missing.errors[0]?.path, "$input.relief.turn");
      assert.equal(jet1Missing.errors[0]?.path, directMissing.errors[0]?.path);
      assert.equal(jet1Missing.errors[0]?.reason, directMissing.errors[0]?.reason);
    }

    // Case 2: valid bearing must apply the zero lower jet so signed zeros match full jet.
    const validChecker: IAutoMovieLoftRelief = {
      ...baseChecker,
      turn: [0, 0, 1],
    };
    const applyValid: ReturnType<typeof prepareReliefJet1Station> =
      prepareReliefJet1Station([validChecker], 1);
    assert.ok(applyValid !== null);
    const negZero = (): AutoMovieVector3Tuple => [-0, -0, -0];
    const directSignedTarget: IAutoMovieLoftSurfaceJet = {
      p: negZero(),
      s: negZero(),
      t: negZero(),
      ss: negZero(),
      st: negZero(),
      tt: negZero(),
    };
    const jet1SignedTarget: {
      p: AutoMovieVector3Tuple;
      s: AutoMovieVector3Tuple;
      t: AutoMovieVector3Tuple;
    } = { p: negZero(), s: negZero(), t: negZero() };
    const directSigned: IAutoMovieResult<null, IAutoMovieGeometryError> = jet(
      directSignedTarget,
      [validChecker],
      1,
      1,
    );
    const jet1Signed: IAutoMovieResult<null, IAutoMovieGeometryError> =
      applyValid(jet1SignedTarget, 1);
    assert.equal(directSigned.success, true);
    assert.equal(jet1Signed.success, true);
    assert.ok(Math.abs(directSignedTarget.st[0] - 1) <= 1e-12);
    for (const key of ["p", "s", "t"] as const)
      for (let k: number = 0; k < 3; ++k)
        assert.ok(
          Object.is(jet1SignedTarget[key][k], directSignedTarget[key][k]),
          `signed-zero ${key}[${k}]`,
        );
  });

  test("prepared station closures never reread relief.stations or relief.phases across 32 phase queries and match point/phase/jet bitwise", (): void => {
    const rawTurned: IAutoMovieLoftRelief = {
      ...bump,
      name: "turned",
      turn: [0, 0, 1],
    };
    const rawBearing: IAutoMovieLoftRelief = {
      ...bump,
      name: "bearing",
      stations: { start: 14, end: 34 },
      turn: [0, 0, 1],
      bearing: {
        turn: Array.from(
          { length: 49 },
          (_: unknown, index: number): number =>
            0.2 + 0.015 * (index % 7) - 0.01 * Math.floor(index / 7),
        ),
        tilt: Array.from(
          { length: 49 },
          (_: unknown, index: number): number =>
            -0.1 + 0.012 * Math.floor(index / 7) + 0.008 * (index % 7),
        ),
      },
    };
    let stationReads: number = 0;
    let phaseWindowReads: number = 0;
    const trackRelief = (raw: IAutoMovieLoftRelief): IAutoMovieLoftRelief => ({
      ...raw,
      get stations(): IAutoMovieLoftRelief["stations"] {
        ++stationReads;
        return raw.stations;
      },
      get phases(): IAutoMovieLoftRelief["phases"] {
        ++phaseWindowReads;
        return raw.phases;
      },
    });
    const rawReliefs: readonly IAutoMovieLoftRelief[] = [
      bump,
      rawTurned,
      rawBearing,
    ];
    const trackedReliefs: readonly IAutoMovieLoftRelief[] =
      rawReliefs.map(trackRelief);

    const applyPoint: ReturnType<typeof prepareReliefPointStation> =
      prepareReliefPointStation(trackedReliefs, 20, false);
    const applyPhase: ReturnType<typeof prepareReliefPhaseStation> =
      prepareReliefPhaseStation(trackedReliefs, 20, false);
    const applyJet1: ReturnType<typeof prepareReliefJet1Station> =
      prepareReliefJet1Station(trackedReliefs, 20);
    const applyJet: ReturnType<typeof prepareReliefJetStation> =
      prepareReliefJetStation(trackedReliefs, 20);
    assert.ok(applyPoint !== null);
    assert.ok(applyPhase !== null);
    assert.ok(applyJet1 !== null);
    assert.ok(applyJet !== null);
    assert.ok(stationReads > 0);
    assert.ok(phaseWindowReads > 0);
    const preparedStationReads: number = stationReads;
    const preparedPhaseWindowReads: number = phaseWindowReads;

    for (let i: number = 0; i < 32; ++i) {
      const t: number = (1.1 * i) / 31;
      const pPrepared: AutoMovieVector3Tuple = [1, 2, 3];
      const pDirect: AutoMovieVector3Tuple = [1, 2, 3];
      assert.equal(applyPoint(pPrepared, t).success, true);
      assert.equal(point(pDirect, rawReliefs, 20, t, false).success, true);
      for (let k: number = 0; k < 3; ++k)
        assert.ok(Object.is(pPrepared[k], pDirect[k]), `point[${k}] at ${t}`);

      const phPrepared: { p: AutoMovieVector3Tuple; t: AutoMovieVector3Tuple } =
        { p: [1, 2, 3], t: [0.1, -0.2, 0.3] };
      const phDirect: { p: AutoMovieVector3Tuple; t: AutoMovieVector3Tuple } = {
        p: [1, 2, 3],
        t: [0.1, -0.2, 0.3],
      };
      assert.equal(applyPhase(phPrepared, t).success, true);
      assert.equal(phase(phDirect, rawReliefs, 20, t, false).success, true);
      for (let k: number = 0; k < 3; ++k) {
        assert.ok(
          Object.is(phPrepared.p[k], phDirect.p[k]),
          `phase.p[${k}] at ${t}`,
        );
        assert.ok(
          Object.is(phPrepared.t[k], phDirect.t[k]),
          `phase.t[${k}] at ${t}`,
        );
      }

      const j1Prepared: {
        p: AutoMovieVector3Tuple;
        s: AutoMovieVector3Tuple;
        t: AutoMovieVector3Tuple;
      } = { p: [1, 2, 3], s: [0.2, 0, 0], t: [0, 0.3, 0] };
      const jPrepared: IAutoMovieLoftSurfaceJet = {
        p: [1, 2, 3],
        s: [0.2, 0, 0],
        t: [0, 0.3, 0],
        ss: [0, 0, 0],
        st: [0, 0, 0],
        tt: [0, 0, 0],
      };
      const jDirect: IAutoMovieLoftSurfaceJet = {
        p: [1, 2, 3],
        s: [0.2, 0, 0],
        t: [0, 0.3, 0],
        ss: [0, 0, 0],
        st: [0, 0, 0],
        tt: [0, 0, 0],
      };
      assert.equal(applyJet1(j1Prepared, t).success, true);
      assert.equal(applyJet(jPrepared, t).success, true);
      assert.equal(jet(jDirect, rawReliefs, 20, t).success, true);
      for (const key of ["p", "s", "t"] as const)
        for (let k: number = 0; k < 3; ++k)
          assert.ok(
            Object.is(j1Prepared[key][k], jDirect[key][k]),
            `jet1.${key}[${k}] at ${t}`,
          );
      for (const key of ["p", "s", "t", "ss", "st", "tt"] as const)
        for (let k: number = 0; k < 3; ++k)
          assert.ok(
            Object.is(jPrepared[key][k], jDirect[key][k]),
            `jet.${key}[${k}] at ${t}`,
          );
    }

    assert.equal(stationReads, preparedStationReads);
    assert.equal(phaseWindowReads, preparedPhaseWindowReads);
  });
});
