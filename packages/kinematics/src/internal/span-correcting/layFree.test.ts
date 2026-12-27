import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointMotion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countPassed } from "../approach-laying/countPassed";
import { standCurve } from "../curve-writing/standCurve";
import { addCurves } from "../least-work/addCurves";
import type { ITimed } from "../leg-solving/ITimed";
import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { layFree } from "./layFree";

interface ICase {
  readonly name: string;
  readonly turns: boolean;
  readonly seconds: number;
  readonly places: readonly [number, number];
  readonly rates: readonly [number, number];
  readonly limits: { readonly speed: number; readonly acceleration: number; readonly least: number; readonly most: number };
}

// Both ends let go of the ground and meet it with a speed towards the near end of the range. Over the whole time those
// speeds go v T / 4 beyond the middle of the way, which is outside in both.
const CASES: readonly ICase[] = [
  { name: "a knee between a leave and a landing", turns: true, seconds: 0.4, places: [56.39, 59.85], rates: [-817, 751], limits: { speed: 1080, acceleration: 10800, least: 2, most: 140 } },
  { name: "a slide of a machine between two carriages", turns: false, seconds: 0.6, places: [0.25, 0.25], rates: [-2, 2], limits: { speed: 3, acceleration: 60, least: 0, most: 1 } },
];

const piece = (seconds: number, from: number, leaves: number, to: number, comes: number): IAutoMovieStagedCurve => {
  const coefficients: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, seconds, from, leaves, to, comes);
  return { kind: "scalar", width: 1, times: Float64Array.of(0, seconds), coefficients };
};

const time = ({ turns, seconds, places, limits: { speed, acceleration, least, most } }: ICase, statements: readonly IAutoMovieStagingStatement[]): ITimed => {
  const freedom: IAutoMovieRigFreedom = { range: { least, most }, rest: places[0], speed, acceleration };
  const motion: IAutoMovieRigJointMotion = {
    type: "axes", axes: [{ id: "turn", motion: turns ? "turn" : "slide", direction: { x: 1, y: 0, z: 0 }, ...freedom }],
  };
  return timeStaging({
    ...TRIAL_SETTING, id: "lay-free", end: atMoment("end"),
    bodies: [placeBody("leg", drawChain("leg", [{ length: 0.4, motion }]), { place: TRIAL_ORIGIN })],
    statements: [momentAt("begin", 0), momentAt("mid", seconds / 2), momentAt("end", seconds), ...statements],
  });
};

/** The movement below from rest to rest, and a correction that brings both speeds. */
const lay = (one: ICase, statements: readonly IAutoMovieStagingStatement[] = [], share: number = 1): {
  readonly given: IAutoMovieResolvedPieces;
  readonly laid: IAutoMovieResolvedPieces;
  readonly sumOf: (part: IAutoMovieResolvedPieces) => IAutoMovieStagedCurve;
} => {
  const { seconds, places: [from, to], rates: [leaves, comes] } = one;
  const interval = { start: 0, end: seconds };
  const partOf = (curve: IAutoMovieStagedCurve): IAutoMovieResolvedPieces => ({
    body: 0, interval, holder: -1, place: standCurve("place", [0, 0, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [curve], still: new Float64Array(1),
  });
  const below: IAutoMovieResolvedPieces = partOf(piece(seconds, from, 0, to, 0));
  const given: IAutoMovieResolvedPieces = partOf(piece(seconds, 0, share * leaves, 0, share * comes));
  return {
    given,
    laid: layFree(time(one, statements), [below], given, [0, seconds]),
    sumOf: ({ coordinates: [curve] }) => addCurves(below.coordinates[0]!, curve!),
  };
};

describe("layFree", (): void => {
  test.each(CASES)("$name is laid with both speeds, within its range and its limits", (one): void => {
    const { given, laid, sumOf } = lay(one);
    assert.ok(countPassed(sumOf(given), one.limits, 1e-6) > 0);
    const sum: IAutoMovieStagedCurve = sumOf(laid);
    assert.equal(countPassed(sum, one.limits, 1e-6), 0);
    for (const [index, second] of [0, one.seconds].entries()) {
      near(evaluateStagedCurve(sum, second)[0]!, one.places[index]!, 1e-6 * one.limits.most, `The place at ${second} s`);
      near(evaluateStagedCurve(sum, second, 1)[0]!, one.rates[index]!, 1e-6 * one.limits.speed, `The speed at ${second} s`);
    }
  });

  test.each(CASES)("$name keeps its way where nothing is passed, and where something is stated in between", (one): void => {
    const slow = lay(one, [], 0.1);
    assert.equal(slow.laid, slow.given);
    const stated = lay(one, [goalOnValue({ id: "asked", at: atMoment("mid"), body: "leg", of: "joint-1", axis: "turn", value: one.places[0], spread: 0 })]);
    assert.equal(stated.laid, stated.given);
  });
});
