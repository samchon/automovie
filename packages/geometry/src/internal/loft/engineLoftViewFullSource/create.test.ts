import assert from "node:assert/strict";
import { readGeometryRefusal } from "../../test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { requireLoftSample } from "../../test/engine/geometry/requireLoftSample";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { ConstructionNativeContinuation as Made } from "../../test/engine/construction/ConstructionNativeContinuation";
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

  test("reads its part only while it is made, and the axis once for a prepared station", () => {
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

    for (const s of [0.9, 0.2, 0.9]) {
      requireGeometryValue(first.point(s, 1));
      requireGeometryValue(second.jet(s, 1));
    }
    assert.equal(stationReads, preparedStations);
    assert.equal(sideReads, preparedSides);

    axisCalls = 0;
    const ring: ReturnType<typeof first.pointAt> = first.pointAt(0.5);
    for (const phi of [0, 2, 1]) requireLoftSample(ring, phi);
    assert.equal(axisCalls, 1);
  });

  test("reads the axis once for each declared station, in any order, and gives the undeclared reading", (): void => {
    const input: IAutoMovieViewPart = Made.source("round", 16, 24);
    const stations: number[] = [1, 2 / 3, 1 / 3];
    const calls: [number, number] = [0, 0];
    const declared: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create({
      ...input,
      stations: [0, 1 / 3, 0.5, 2 / 3, 1],
      axis: {
        at(s) {
          ++calls[0];
          return input.axis.at(s);
        },
        jet(s, parameter) {
          ++calls[1];
          return input.axis.jet!(s, parameter);
        },
      },
    }));
    const original: IAutoMovieLoftViewFullSource.IReader = requireGeometryValue(create(input));
    for (const s of [...stations, ...[...stations].reverse()]) {
      assert.deepEqual(declared.point(s, 0.4), original.point(s, 0.4));
      assert.deepEqual(declared.jet(s, 0.4), original.jet(s, 0.4));
    }
    assert.deepEqual(calls, [3, 3]);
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
    const phases: number[] = [0.5, 2, 4];
    for (const phi of phases)
      assert.deepEqual(requireGeometryValue(reader.point(0.5, phi)), requireLoftSample(ring, phi));
    // pointAt and the first point prepare the station once each. The later phases read what is kept.
    assert.equal(axisAtCalls, 2);
    assert.equal(reliefStationReads, preparedReliefReadsAfterPointAt + 1);

    const beforeJetReliefReads: number = reliefStationReads;
    for (const phi of phases)
      assert.ok(near(requireGeometryValue(reader.jet(0.5, phi)).p, requireLoftSample(ring, phi)));
    assert.equal(axisJetCalls, 1);
    assert.equal(reliefStationReads, beforeJetReliefReads + 1);
  });

  test("keeps its own copy of a frame that the axis reuses, and its last station across refused reads", (): void => {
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

    // Neither a held reader nor a kept station sees the frame that later stations write.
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

    // A refused read neither replaces the kept station nor shares its result with another one.
    const beforeOutCalls: number = axisAtCalls;
    const firstFail: IAutoMovieResult<
      AutoMovieVector3Tuple,
      IAutoMovieGeometryError,
      null
    > = reader.point(-0.5, 0);
    assert.equal(firstFail.success, false);
    for (let i: number = 0; i < 2; ++i) {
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
