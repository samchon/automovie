import assert from "node:assert/strict";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { ConstructionNativeContinuation as Made } from "../../test/engine/construction/ConstructionNativeContinuation";
import { AutoMovieGeometryLoftViewFullSource } from "../../../geometry/loft/AutoMovieGeometryLoftViewFullSource";
import { create } from "./create";
import type { IAutoMovieLoftViewFullSource } from "../../../geometry/loft/IAutoMovieLoftViewFullSource";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieLoftSurfaceJet } from "../../../geometry/loft/IAutoMovieLoftSurfaceJet";
import type { IAutoMovieSolidSurface } from "../../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieViewPart } from "../../../geometry/loft/IAutoMovieViewPart";

// r(y) = 3 + y + y^2 about the y axis over stations 0..1, with ellipse shoulders.
const part: IAutoMovieViewPart = Made.source("circle", 64, 40, 0);
const near = (actual: AutoMovieVector3Tuple, expected: readonly number[]): boolean =>
  actual.every((v: number, i: number): boolean => Math.abs(v - expected[i]!) <= 2e-8);
const KEYS = ["p", "s", "t", "ss", "st", "tt"] as const;

describe("create", () => {
  test("reads the original point and second-order jet of the closed circle", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(part));
    assert.deepEqual(reader.domain, [0, 1]);
    for (const s of [0, 0.125, 0.5, 0.9, 1])
      for (const phi of [-0.31, 0, 0.77, 3.7]) {
        const expected: IAutoMovieLoftSurfaceJet = Made.oracle(s, phi, 1);
        const jet: IAutoMovieSolidSurface.IJet = requireGeometryValue(reader.jet(s, phi));
        [jet.p, jet.u, jet.v, jet.uu, jet.uv, jet.vv].forEach((vector: AutoMovieVector3Tuple, i: number): void =>
          assert.ok(near(vector, expected[KEYS[i]!]), `${KEYS[i]} at ${s}/${phi}`),
        );
        assert.ok(near(requireGeometryValue(reader.point(s, phi)), expected.p), `point at ${s}/${phi}`);
      }
  });

  test("keeps a prepared point reader at its own station across other reads", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(part));
    const held: ReturnType<typeof reader.pointAt> = reader.pointAt(0.5);
    const first: AutoMovieVector3Tuple = requireLoftSample(held, 0.77);
    requireGeometryValue(reader.point(0.125, 3.7));
    requireLoftSample(reader.pointAt(0.9), 0.2);
    assert.deepEqual(requireLoftSample(held, 0.77), first);
    assert.ok(near(first, Made.oracle(0.5, 0.77, 1).p));
    // Repeated and shuffled reads at one station give one point and jet.
    const order: number[] = [0.5, 0.125, 0.5, 0.9, 0.5];
    const points: AutoMovieVector3Tuple[] = order.map((s: number): AutoMovieVector3Tuple => requireGeometryValue(reader.point(s, 1.3)));
    assert.deepEqual(points[0], points[2]);
    assert.deepEqual(points[0], points[4]);
    const jets: IAutoMovieSolidSurface.IJet[] = order.map((s: number): IAutoMovieSolidSurface.IJet => requireGeometryValue(reader.jet(s, 1.3)));
    assert.deepEqual(jets[0], jets[2]);
    assert.deepEqual(jets[0], jets[4]);
  });

  test("refuses a query outside the source domain", () => {
    const reader: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(part));
    for (const s of [-0.01, 1.01]) {
      assert.match(readGeometryRefusal(reader.point(s, 0)), /Full native query is outside its actual source domain\./);
      assert.match(readGeometryRefusal(reader.jet(s, 0)), /Full native query is outside its actual source domain\./);
    }
  });

  test("refuses a part without an admitted direct scalar source", () => {
    assert.match(readGeometryRefusal(create({ ...part, stations: [1, 1] })), /no increasing declared station interval/);
    assert.match(readGeometryRefusal(create({ ...part, fullness: { kind: "girth", girth: part.side.positive } })), /needs an admitted direct scalar source/);
  });

  test("prepares loft tables once across N=10 vs N=200 shuffled point/jet samples and evaluates axis.at once per pointAt (#4835)", () => {
    let stationReads: number = 0;
    let sideReads: number = 0;
    let axisCalls: number = 0;
    const observed: IAutoMovieViewPart = {
      ...part,
      get stations(): IAutoMovieViewPart["stations"] {
        ++stationReads;
        return part.stations;
      },
      get side(): IAutoMovieViewPart["side"] {
        ++sideReads;
        return part.side;
      },
      axis: {
        ...part.axis,
        at: (s: number) => {
          ++axisCalls;
          return part.axis.at(s);
        },
      },
    };
    const first: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(observed));
    const second: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(observed));
    const preparedStations: number = stationReads;
    const preparedSides: number = sideReads;
    assert.ok(preparedStations > 0);
    assert.ok(preparedSides > 0);

    // Sample point() and jet() across N=10 then N=200 repeated/reversed/shuffled/interleaved queries.
    for (const samples of [10, 200]) {
      for (let k: number = 0; k < samples; ++k) {
        const s: number = ((k * 29) % samples) / Math.max(1, samples - 1);
        const phi: number = ((k * 53) % samples) * ((2 * Math.PI) / samples);
        const p1: AutoMovieVector3Tuple = requireGeometryValue(first.point(s, phi));
        const j2: IAutoMovieSolidSurface.IJet = requireGeometryValue(second.jet(1 - s, -phi));
        assert.ok(near(p1, Made.oracle(s, phi, 1).p));
        assert.ok(near(j2.p, Made.oracle(1 - s, -phi, 1).p));
      }
    }
    assert.equal(stationReads, preparedStations);
    assert.equal(sideReads, preparedSides);

    // pointAt(s) evaluates axis.at(s) once regardless of N=10 vs N=200 phase reads.
    axisCalls = 0;
    const ring: ReturnType<typeof first.pointAt> = first.pointAt(0.5);
    assert.equal(axisCalls, 1);
    for (const samples of [10, 200]) {
      for (let k: number = 0; k < samples; ++k) {
        const phi: number = ((k * 41) % samples) * ((2 * Math.PI) / samples);
        assert.ok(near(requireLoftSample(ring, phi), Made.oracle(0.5, phi, 1).p));
      }
    }
    assert.equal(axisCalls, 1);
  });

  test("declared stations preserve shuffled points, jets and refusals with one preparation per reader", (): void => {
    for (const count of [3, 13, 26]) {
      const input: IAutoMovieViewPart = Made.source("round", 16, 24);
      const stations: number[] = Array.from(
        { length: count },
        (_: unknown, i: number): number => (count - i) / count,
      );
      const grid: number[] = [...new Set([...input.stations, ...stations])]
        .sort((a: number, b: number): number => a - b);
      const calls: [number, number][] = [[0, 0], [0, 0]];
      function planned(reads: [number, number]): IAutoMovieLoftViewFullSource.IReader {
        return requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create({
          ...input,
          stations: grid,
          axis: {
            at(s) {
              ++reads[0];
              return input.axis.at(s);
            },
            jet(s, parameter) {
              ++reads[1];
              return input.axis.jet!(s, parameter);
            },
          },
        }));
      }
      const declared: IAutoMovieLoftViewFullSource.IReader[] = calls.map(planned);
      const original: IAutoMovieLoftViewFullSource.IReader[] = declared.map(
        (): IAutoMovieLoftViewFullSource.IReader =>
          requireGeometryValue(AutoMovieGeometryLoftViewFullSource.create(input)),
      );
      for (const order of [stations, [...stations].reverse(), stations]) {
        const refusal: ReturnType<IAutoMovieLoftViewFullSource.IReader["jet"]> =
          declared[0]!.jet(-1, 0);
        assert.match(readGeometryRefusal(refusal), /domain/);
        assert.deepEqual(refusal, original[0]!.jet(-1, 0));
        for (const [index, s] of order.entries()) {
          const t: number = index / count;
          const expected: IAutoMovieLoftSurfaceJet = Made.oracle(s, t, 1);
          for (const k of [1, 0]) {
            const point: ReturnType<IAutoMovieLoftViewFullSource.IReader["point"]> =
              declared[k]!.point(s, t);
            const jet: ReturnType<IAutoMovieLoftViewFullSource.IReader["jet"]> =
              declared[k]!.jet(s, t);
            assert.deepEqual(point, original[k]!.point(s, t));
            assert.deepEqual(jet, original[k]!.jet(s, t));
            assert.ok(near(requireGeometryValue(point), expected.p));
            const j: IAutoMovieSolidSurface.IJet = requireGeometryValue(jet);
            [j.p, j.u, j.v, j.uu, j.uv, j.vv].forEach(
              (vector: AutoMovieVector3Tuple, i: number): void =>
                assert.ok(near(vector, expected[KEYS[i]!]), `${KEYS[i]} at ${s}/${t}`),
            );
          }
        }
      }
      assert.deepEqual(calls, [[count, count], [count, count]]);
    }
  });

  test("caches station preparation across repeated point(s, phi), jet(s, phi), and relief queries at one station", (): void => {
    let axisAtCalls: number = 0;
    let axisJetCalls: number = 0;
    let reliefStationReads: number = 0;
    const rawRelief: IAutoMovieLoftRelief = {
      name: "bump",
      stations: { start: 0.1, end: 0.9 },
      phases: { start: 0, end: 1 },
      axis: [1, 0, 0],
      turn: [0, 0, 1],
      rows: 7,
      columns: 7,
      heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
        index === 24 ? 0.5 : 0,
      ),
    };
    const trackedRelief: IAutoMovieLoftRelief = {
      ...rawRelief,
      get stations(): IAutoMovieLoftRelief["stations"] {
        ++reliefStationReads;
        return rawRelief.stations;
      },
    };
    const rawAxisJet: NonNullable<IAutoMovieViewPart["axis"]["jet"]> =
      part.axis.jet!;
    const reader: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(
      create({
        ...part,
        reliefs: [trackedRelief],
        axis: {
          ...part.axis,
          at: (s: number) => {
            ++axisAtCalls;
            return part.axis.at(s);
          },
          jet: (s: number, parameter?: Parameters<typeof rawAxisJet>[1]) => {
            ++axisJetCalls;
            return rawAxisJet.call(part.axis, s, parameter);
          },
        },
      }),
    );

    const ring: ReturnType<typeof reader.pointAt> = reader.pointAt(0.5);
    assert.equal(axisAtCalls, 1);
    const preparedReliefReadsAfterPointAt: number = reliefStationReads;
    for (let k: number = 0; k < 20; ++k) {
      const phi: number = (2 * Math.PI * k) / 20;
      const fromRing: AutoMovieVector3Tuple = requireLoftSample(ring, phi);
      const fromPoint: AutoMovieVector3Tuple = requireGeometryValue(
        reader.point(0.5, phi),
      );
      for (let c: number = 0; c < 3; ++c)
        assert.ok(Object.is(fromPoint[c], fromRing[c]));
    }
    // pointAt(0.5) + first point(0.5, phi) each prepare station 0.5 once; 19 remaining phases hit cache.
    assert.equal(axisAtCalls, 2);
    assert.equal(reliefStationReads, preparedReliefReadsAfterPointAt + 1);

    const beforeJetReliefReads: number = reliefStationReads;
    for (let k: number = 0; k < 20; ++k) {
      const phi: number = (2 * Math.PI * k) / 20;
      const j: IAutoMovieSolidSurface.IJet = requireGeometryValue(
        reader.jet(0.5, phi),
      );
      assert.ok(Number.isFinite(j.p[0]));
    }
    assert.equal(axisJetCalls, 1);
    assert.equal(reliefStationReads, beforeJetReliefReads + 1);
  });

  test("snapshots axis.at frames and isolates failure objects without evicting valid LRU stations", (): void => {
    const scratchOrigin: AutoMovieVector3Tuple = [0, 0, 0];
    const scratchU: AutoMovieVector3Tuple = [1, 0, 0];
    const scratchV: AutoMovieVector3Tuple = [0, 0, 1];
    const scratchFrame: IAutoMovieLoftSectionFrame = {
      origin: scratchOrigin,
      u: scratchU,
      v: scratchV,
    };
    let axisAtCalls: number = 0;
    const reader: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(
      create({
        ...part,
        axis: {
          ...part.axis,
          at: (s: number): IAutoMovieLoftSectionFrame => {
            ++axisAtCalls;
            const real: IAutoMovieLoftSectionFrame = part.axis.at(s);
            scratchOrigin[0] = real.origin[0];
            scratchOrigin[1] = real.origin[1];
            scratchOrigin[2] = real.origin[2];
            scratchU[0] = real.u[0];
            scratchU[1] = real.u[1];
            scratchU[2] = real.u[2];
            scratchV[0] = real.v[0];
            scratchV[1] = real.v[1];
            scratchV[2] = real.v[2];
            return scratchFrame;
          },
        },
      }),
    );

    // Held pointAt(0.5) and cached point(0.5, phi) must not see mutated scratch after other stations.
    const held: ReturnType<typeof reader.pointAt> = reader.pointAt(0.5);
    const pAtHalf: AutoMovieVector3Tuple = requireGeometryValue(
      reader.point(0.5, 0.77),
    );
    requireGeometryValue(reader.point(0.125, 0.77));
    requireGeometryValue(reader.point(0.9, 0.77));
    const heldAfter: AutoMovieVector3Tuple = requireLoftSample(held, 0.77);
    const cachedAfter: AutoMovieVector3Tuple = requireGeometryValue(
      reader.point(0.5, 0.77),
    );
    assert.deepEqual(heldAfter, pAtHalf);
    assert.deepEqual(cachedAfter, pAtHalf);
    assert.ok(near(cachedAfter, Made.oracle(0.5, 0.77, 1).p));

    // Repeated out-of-domain failures must not evict cached station 0.5 or share failure objects.
    const beforeOutCalls: number = axisAtCalls;
    const firstFail: IAutoMovieResult<
      AutoMovieVector3Tuple,
      IAutoMovieGeometryError,
      null
    > = reader.point(-0.5, 0);
    assert.equal(firstFail.success, false);
    for (let i: number = 0; i < 12; ++i) {
      const fail: IAutoMovieResult<
        AutoMovieVector3Tuple,
        IAutoMovieGeometryError,
        null
      > = reader.point(-0.5 - i * 0.1, 0);
      assert.equal(fail.success, false);
      assert.notEqual(fail, firstFail);
    }
    const repeatFail: IAutoMovieResult<
      AutoMovieVector3Tuple,
      IAutoMovieGeometryError,
      null
    > = reader.point(-0.5, 0);
    assert.equal(repeatFail.success, false);
    assert.notEqual(repeatFail, firstFail);
    const afterOut: AutoMovieVector3Tuple = requireGeometryValue(
      reader.point(0.5, 0.77),
    );
    assert.deepEqual(afterOut, pAtHalf);
    assert.equal(axisAtCalls, beforeOutCalls);
  });
});
