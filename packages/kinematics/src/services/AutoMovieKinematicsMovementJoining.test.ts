import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMovementJoining } from "./AutoMovieKinematicsMovementJoining";

const readScalar = (curve: IAutoMovieStagedCurve, second: number): number => {
  const out = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", out);
  return out[0]!;
};

const readPlace = (curve: IAutoMovieStagedCurve, second: number): readonly [number, number, number] => {
  const out = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", out);
  return [out[0]!, out[1]!, out[2]!];
};

const linePlace = (start: number, end: number, fromX: number, toX: number): IAutoMovieStagedCurve => {
  const h = end - start;
  const vx = (toX - fromX) / h;
  return {
    kind: "place",
    width: 3,
    times: Float64Array.of(start, end),
    coefficients: Float64Array.of(fromX, vx, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
  };
};

const stillAttitude = (start: number, end: number): IAutoMovieStagedCurve => ({
  kind: "attitude",
  width: 4,
  times: Float64Array.of(start, end),
  coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
});

describe("AutoMovieKinematicsMovementJoining", (): void => {
  test("cutCurve, cut, follow, layRuns, and isSameFrame preserve values across scales and time spans", (): void => {
    for (const [valScale, timeScale] of [[1e-2, 0.1], [1e2, 10]] as const) {
      // Cubic scalar curve s(t) = valScale * ((t / timeScale)^3) on [0, 4*timeScale].
      const invT = 1 / timeScale;
      const scalar: IAutoMovieStagedCurve = {
        kind: "scalar",
        width: 1,
        times: Float64Array.of(0, 4 * timeScale),
        coefficients: Float64Array.of(0, 0, 0, valScale * invT * invT * invT),
      };
      const cutScalar = AutoMovieKinematicsMovementJoining.cutCurve(scalar, 1 * timeScale, 3 * timeScale);
      assert.equal(cutScalar.times[0], 1 * timeScale);
      assert.equal(cutScalar.times.at(-1), 3 * timeScale);
      for (const frac of [1, 1.5, 2.25, 3]) {
        const t = frac * timeScale;
        assert.ok(Math.abs(readScalar(cutScalar, t) - readScalar(scalar, t)) <= 1e-10 * valScale);
      }

      // Build pieces on [0, 2*T] and [2*T, 4*T], cut and follow them.
      const pieceA: IAutoMovieResolvedPieces = {
        body: 0,
        holder: -1,
        interval: { start: 0, end: 2 * timeScale },
        place: linePlace(0, 2 * timeScale, 0, 2 * valScale),
        attitude: stillAttitude(0, 2 * timeScale),
        coordinates: [AutoMovieKinematicsMovementJoining.cutCurve(scalar, 0, 2 * timeScale), null],
        still: Float64Array.of(0, 5 * valScale),
      };
      const pieceB: IAutoMovieResolvedPieces = {
        body: 0,
        holder: -1,
        interval: { start: 2 * timeScale, end: 4 * timeScale },
        place: linePlace(2 * timeScale, 4 * timeScale, 2 * valScale, 4 * valScale),
        attitude: stillAttitude(2 * timeScale, 4 * timeScale),
        coordinates: [null, AutoMovieKinematicsMovementJoining.cutCurve(scalar, 2 * timeScale, 4 * timeScale)],
        still: Float64Array.of(8 * valScale, 5 * valScale),
      };
      const joined = AutoMovieKinematicsMovementJoining.follow(pieceA, pieceB);
      assert.deepEqual(joined.interval, { start: 0, end: 4 * timeScale });
      assert.ok(Math.abs(readPlace(joined.place!, 1 * timeScale)[0] - 1 * valScale) <= 1e-9 * valScale);
      assert.ok(Math.abs(readPlace(joined.place!, 3 * timeScale)[0] - 3 * valScale) <= 1e-9 * valScale);
      assert.ok(Math.abs(readScalar(joined.coordinates[0]!, 3 * timeScale) - 8 * valScale) <= 1e-9 * valScale);
      assert.ok(Math.abs(readScalar(joined.coordinates[1]!, 1 * timeScale) - 5 * valScale) <= 1e-9 * valScale);

      const sliced = AutoMovieKinematicsMovementJoining.cut(joined, { start: 1 * timeScale, end: 3 * timeScale });
      assert.deepEqual(sliced.interval, { start: 1 * timeScale, end: 3 * timeScale });
      assert.ok(Math.abs(readPlace(sliced.place!, 2 * timeScale)[0] - 2 * valScale) <= 1e-9 * valScale);

      // layRuns overlays a loose run over [1*T, 2*T] while preserving outside intervals.
      const runPiece: IAutoMovieResolvedPieces = {
        body: 0,
        holder: -1,
        interval: { start: 1 * timeScale, end: 2 * timeScale },
        place: linePlace(1 * timeScale, 2 * timeScale, 10 * valScale, 20 * valScale),
        attitude: stillAttitude(1 * timeScale, 2 * timeScale),
        coordinates: [null, null],
        still: Float64Array.of(0, 0),
      };
      const overlaid = AutoMovieKinematicsMovementJoining.layRuns([joined], [{ pieces: [runPiece] }]);
      assert.ok(overlaid.length >= 2);
      assert.deepEqual(overlaid.map(({ interval }) => [interval.start, interval.end]), [
        [0, timeScale], [timeScale, 2 * timeScale], [2 * timeScale, 4 * timeScale],
      ]);
      for (const [index, part] of overlaid.entries()) {
        const factor = index === 1 ? 10 : 1;
        for (const side of ["left", "right"] as const) {
          const at = side === "left" ? part.interval.end : part.interval.start;
          const value = new Float64Array(3);
          const rate = new Float64Array(3);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(part.place!, at, side, value, rate);
          assert.ok(Math.abs(value[0]! - factor * at * valScale * invT) <= 1e-9 * valScale);
          assert.ok(Math.abs(rate[0]! - factor * valScale * invT) <= 1e-9 * valScale * invT);
          for (const [axis, below] of joined.coordinates.entries()) {
            const retained = part.coordinates[axis]!;
            const expected = new Float64Array(1);
            const speed = new Float64Array(1);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(below!, at, side, expected, speed);
            AutoMovieGeometryCubicPieceOperations.readStagedCurve(retained, at, side, value, rate);
            assert.ok(Math.abs(value[0]! - expected[0]!) <= 1e-9 * valScale);
            assert.ok(Math.abs(rate[0]! - speed[0]!) <= 1e-9 * valScale * invT);
          }
        }
      }
      const mid = overlaid.find((p) => p.interval.start <= 1.5 * timeScale && p.interval.end >= 1.5 * timeScale);
      assert.ok(mid && mid.place !== null);
      assert.ok(Math.abs(readPlace(mid.place, 1.5 * timeScale)[0] - 15 * valScale) <= 1e-9 * valScale);
    }

    // isSameFrame compares rules and bodies structurally regardless of object identity.
    const f1: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: 2, site: 0, transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const f2: IAutoMovieResolvedFrame = { type: "fixed", body: 1, link: 2, site: 0, transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const f3: IAutoMovieResolvedFrame = { type: "fixed", body: 2, link: 2, site: 0, transform: { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const looseA: IAutoMovieResolvedFrame = {
      type: "loose", body: 0, site: 1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
    const looseB: IAutoMovieResolvedFrame = { ...looseA, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
    const delayedA: IAutoMovieResolvedFrame = {
      type: "derived", bodies: Int32Array.of(1), statements: new Int32Array(0), moment: -1,
      of: [f1], rule: { type: "delayed", frame: { type: "world" }, seconds: 0.25 },
    };
    const delayedB: IAutoMovieResolvedFrame = {
      type: "derived", bodies: Int32Array.of(1), statements: new Int32Array(0), moment: -1,
      of: [f2], rule: { type: "delayed", frame: { type: "world" }, seconds: 0.25 },
    };
    const heldA: IAutoMovieResolvedFrame = {
      type: "derived", bodies: Int32Array.of(1), statements: new Int32Array(0), moment: 3,
      of: [f1], rule: { type: "held", frame: { type: "world" }, at: { type: "instant", id: "m" } },
    };
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(f1, f1), true);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(f1, f2), true);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(f1, f3), false);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(looseA, looseB), true);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(delayedA, delayedB), true);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(delayedA, heldA), false);
  });

  test("cut, cutCurve, follow, and layRuns preserve identity fast paths, repeats, terminals, parted links, and linear overlay scaling", (): void => {
    const plain: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 4),
      coefficients: Float64Array.of(0, 2, 0, 0),
    };
    // Covering interval on a non-repeating curve returns the exact curve object with zero copy.
    assert.equal(AutoMovieKinematicsMovementJoining.cutCurve(plain, -1, 5), plain);
    const repeating: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 2, 0, 0),
      repeats: { count: 5, rise: Float64Array.of(2) },
      terminal: Float64Array.of(10),
    };
    const repSlice = AutoMovieKinematicsMovementJoining.cutCurve(repeating, 1.5, 3.5);
    assert.ok(Math.abs(readScalar(repSlice, 1.5) - 3) < 1e-12);
    assert.ok(Math.abs(readScalar(repSlice, 3.5) - 7) < 1e-12);
    // Out-of-range cut matches direct evaluation of the repeating curve and preserves terminal.
    const clamped = AutoMovieKinematicsMovementJoining.cutCurve(repeating, 5, 6);
    assert.ok(Math.abs(readScalar(clamped, 5.5) - readScalar(repeating, 5.5)) < 1e-12);
    const full = AutoMovieKinematicsMovementJoining.cutCurve(repeating, 0, 5);
    assert.deepEqual(full.terminal, Float64Array.of(18));

    // follow skips curve allocation on stationary equal-still coordinates and handles one-sided null root and parted links.
    const partedA = [{ link: 1, place: linePlace(0, 2, 0, 2), attitude: stillAttitude(0, 2) }];
    const partedB = [{ link: 1, place: linePlace(2, 4, 2, 4), attitude: stillAttitude(2, 4) }];
    const front: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 0, end: 2 },
      place: linePlace(0, 2, 0, 2), attitude: null,
      coordinates: [null, null], still: Float64Array.of(3, 4), parted: partedA,
    };
    const behind: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 2, end: 4 },
      place: null, attitude: null,
      coordinates: [null, null], still: Float64Array.of(3, 4), parted: partedB,
    };
    const chained = AutoMovieKinematicsMovementJoining.follow(front, behind);
    assert.equal(chained.coordinates[0], null);
    assert.equal(chained.coordinates[1], null);
    assert.ok(chained.place !== null);
    assert.equal(chained.parted?.length, 1);

    // Covering cut returns the exact pieces object by identity; zero-length cut and restore match.
    assert.equal(AutoMovieKinematicsMovementJoining.cut(chained, { start: 0, end: 4 }), chained);
    const pointCut = AutoMovieKinematicsMovementJoining.cut(chained, { start: 2, end: 2 });
    assert.deepEqual(pointCut.interval, { start: 2, end: 2 });
    assert.deepEqual(AutoMovieKinematicsMovementJoining.cut(chained, { start: 1, end: 3 }), AutoMovieKinematicsMovementJoining.cut(chained, { start: 1, end: 3 }));

    // layRuns empty fast path, untouched body identity, stacked overlapping runs, zero-length interval, and linear scaling.
    const untouched: IAutoMovieResolvedPieces = {
      body: 1, holder: -1, interval: { start: 0, end: 4 },
      place: linePlace(0, 4, 0, 4), attitude: stillAttitude(0, 4),
      coordinates: [null], still: Float64Array.of(1),
    };
    const baseList = [chained, untouched];
    assert.equal(AutoMovieKinematicsMovementJoining.layRuns(baseList, []), baseList);
    assert.equal(AutoMovieKinematicsMovementJoining.layRuns(baseList, [{ pieces: [] }]), baseList);

    const run1: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 1, end: 3 },
      place: linePlace(1, 3, 5, 7), attitude: stillAttitude(1, 3),
      coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(1, 3), coefficients: Float64Array.of(10, 0, 0, 0) }, null],
      still: Float64Array.of(10, 4),
    };
    const run2: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 1.5, end: 2.5 },
      place: null, attitude: null,
      coordinates: [null, { kind: "scalar", width: 1, times: Float64Array.of(1.5, 2.5), coefficients: Float64Array.of(20, 0, 0, 0) }],
      still: Float64Array.of(0, 20),
    };
    const stacked = AutoMovieKinematicsMovementJoining.layRuns(baseList, [{ pieces: [run1] }, { pieces: [run2] }]);
    assert.equal(stacked.at(-1), untouched);
    const middle = stacked.find((p) => p.body === 0 && p.interval.start === 1.5 && p.interval.end === 2.5);
    assert.ok(middle !== undefined);
    assert.ok(Math.abs(readScalar(middle.coordinates[0]!, 2) - 10) < 1e-12);
    assert.ok(Math.abs(readScalar(middle.coordinates[1]!, 2) - 20) < 1e-12);

    // Zero-length base interval with stacked overlays applies in priority order.
    const instantBase: IAutoMovieResolvedPieces = {
      body: 0, holder: -1, interval: { start: 2, end: 2 },
      place: null, attitude: null, coordinates: [null, null], still: Float64Array.of(0, 0),
    };
    const instantOut = AutoMovieKinematicsMovementJoining.layRuns([instantBase], [{ pieces: [run1] }, { pieces: [run2] }]);
    assert.equal(instantOut.length, 1);
    assert.equal(instantOut[0]!.still[0], 10);
    assert.equal(instantOut[0]!.still[1], 20);

    // N=8 vs 2N=16 disjoint overlays scale linearly in piece visits.
    const measureVisits = (n: number): number => {
      let reads = 0;
      const pieces: IAutoMovieResolvedPieces[] = Array.from({ length: n }, (_, i) => ({
        body: 0, holder: -1, interval: { start: i, end: i + 1 },
        place: linePlace(i, i + 1, i, i + 1), attitude: stillAttitude(i, i + 1),
        coordinates: [null], still: Float64Array.of(0),
      }));
      const runs = Array.from({ length: n }, (_, i) => {
        const piece: IAutoMovieResolvedPieces = {
          body: 0, holder: -1, interval: { start: i + 0.25, end: i + 0.75 },
          place: linePlace(i + 0.25, i + 0.75, 0, 1), attitude: stillAttitude(i + 0.25, i + 0.75),
          coordinates: [null], still: Float64Array.of(0),
        };
        return {
          pieces: [{
            ...piece,
            get coordinates() {
              ++reads;
              return piece.coordinates;
            },
          }],
        };
      });
      const out = AutoMovieKinematicsMovementJoining.layRuns(pieces, runs);
      assert.equal(out.length, 3 * n);
      return reads;
    };
    const r8 = measureVisits(8);
    const r16 = measureVisits(16);
    assert.ok(r8 > 0);
    assert.equal(r16, 2 * r8);
  });
});
