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
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(f1, f2), true);
    assert.equal(AutoMovieKinematicsMovementJoining.isSameFrame(f1, f3), false);
  });
});
