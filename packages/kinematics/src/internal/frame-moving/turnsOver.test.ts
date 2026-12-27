import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { turnsOfFlight } from "../flight-timing/turnsOfFlight";
import { createDrive } from "../test/trial/createDrive";
import { near } from "../test/trial/near";
import { withTimed } from "../test/trial/withTimed";
import { turnsOver } from "./turnsOver";

/**
 * An even turn about the axis X that starts a third of a circle on.
 *
 * @param degrees Its size over 2 seconds.
 * @param flips Whether every second piece has the other sign of its four numbers.
 */
const spin = (degrees: number, flips: boolean): IAutoMovieStagedCurve => {
  const pieces: number = 12;
  const length: number = 2 / pieces;
  const coefficients: Float64Array = new Float64Array(16 * pieces);
  const rate: number = (degrees * Math.PI) / 180 / 4;
  const halfAt = (second: number): number => Math.PI / 3 + rate * second;
  for (let piece: number = 0; piece < pieces; ++piece) {
    const [from, to]: readonly [number, number] = [halfAt(piece * length), halfAt((piece + 1) * length)];
    const sign: number = flips && piece % 2 === 1 ? -1 : 1;
    const write = (component: number, value: (half: number) => number, change: (half: number) => number): void =>
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 16 * piece + 4 * component, length,
        sign * value(from), sign * rate * change(from), sign * value(to), sign * rate * change(to),
      );
    write(0, AutoMovieGeometryMath.sin, AutoMovieGeometryMath.cos);
    write(3, AutoMovieGeometryMath.cos, (half) => -AutoMovieGeometryMath.sin(half));
  }
  return { kind: "attitude", width: 4, times: Float64Array.from({ length: pieces + 1 }, (_, index) => index * length), coefficients };
};

describe("The whole turns that an attitude makes", (): void => {
  test("compressed turns and neighbouring curves are counted before rounding", () => {
    const one = spin(720, true);
    const compressed = { ...one, repeats: { count: 3, rise: new Float64Array(4) } };
    assert.equal(turnsOver(compressed, { start: 2, end: 6 })?.count, 4);
    assert.equal(turnsOver(compressed, { start: 0.5, end: 5.5 })?.count, 5);
    assert.equal(turnsOver(compressed, { start: 2, end: 2 }), null);
    withTimed(createDrive([]), (timed) => {
      const pieces = [2, 0].map((start) => ({
        body: 1, holder: -1, interval: { start, end: start + 2 },
        attitude: { ...one, times: one.times.map((time) => start + time) },
        place: null, coordinates: [], still: new Float64Array(0),
      }));
      const answer = turnsOfFlight(timed, { pieces }, 1, { start: 0.5, end: 3.5 });
      assert.ok(answer.success);
      assert.equal(answer.value?.count, 3);
      assert.equal(turnsOfFlight(timed, { pieces: pieces.slice(1) }, 1, { start: 0, end: 4 }).value, null);
    });
  });

  test("a turn of less than half a circle is the shortest one", (): void => {
    for (const degrees of [0, 100, -170]) assert.equal(turnsOver(spin(degrees, false), { start: 0, end: 2 }), null);
  });

  test("a longer one is told with its axis and its count beside the part that remains", (): void => {
    for (const flips of [false, true])
      for (const [degrees, count] of [[190, 1], [360, 1], [450, 1], [-270, 1], [600, 2], [-1000, 3]] as const) {
        const turns = turnsOver(spin(degrees, flips), { start: 0, end: 2 })!;
        assert.equal(turns.count, count, `${degrees} degrees`);
        near(turns.axis.x, Math.sign(degrees), 1e-9, `The axis of ${degrees} degrees`);
      }
  });

  test("only the seconds that are asked count", (): void => {
    assert.equal(turnsOver(spin(720, false), { start: 0.5, end: 0.9 }), null);
    assert.equal(turnsOver(spin(720, false), { start: 0.5, end: 1.5 })!.count, 1);
  });
});
