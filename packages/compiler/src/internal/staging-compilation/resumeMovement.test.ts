import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playInLegs } from "../test/playInLegs";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";

type Played = ReturnType<typeof playInLegs>;

/** The cart comes to the middle of its way after 2 s. */
const half: IAutoMovieStagingStatement = {
  type: "instant", id: "half way", location: TRIAL_LOCATION,
  at: {
    type: "event",
    that: { type: "within", within: { least: 2 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } } },
  },
};
const turns = (id: string, at: string, value: number, after: number = 0): IAutoMovieStagingStatement =>
  goalOnValue({ id, at: atMoment(at, after), body: "arm", of: "h0", axis: "turn", value, spread: 0 });
/** What is said of the arm until the cart is half way. */
const until = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingStatement => ({
  type: "group", id: "first", location: TRIAL_LOCATION, until: atMoment("half way"), statements,
});

/** The drive with an arm of one hinge beside it. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  return {
    ...drive,
    bodies: [...drive.bodies.filter(({ id }) => id !== "crate"), placeBody("arm", createReachRig("arm", ["y"], 0.5, 0), {}, true)],
  };
};

const pieceAt = ({ timed, played }: Played, body: string, second: number, side: AutoMovieCompilerSide): IAutoMovieResolvedPieces => {
  const number: number = timed.staging.bodies.findIndex(({ id }) => id === body);
  const found = played.movement.pieces.find(
    ({ body: own, interval: { start, end } }) => own === number && (side === "left" ? start < second && second <= end : start <= second && second < end),
  );
  assert.ok(found !== undefined, `${body} has no movement at ${second} s.`);
  return found;
};
const read = (curve: IAutoMovieStagedCurve | null, second: number, side: AutoMovieCompilerSide, component: number): { readonly value: number; readonly rate: number } => {
  assert.ok(curve !== null, "It moves.");
  const [values, rates]: readonly [Float64Array, Float64Array] = [new Float64Array(curve.width), new Float64Array(curve.width)];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, 0);
  return { value: values[component]!, rate: rates[component]! };
};
const turnAt = (played: Played, second: number, side: AutoMovieCompilerSide) => read(pieceAt(played, "arm", second, side).coordinates[0]!, second, side, 0);
const wayAt = (played: Played, second: number, side: AutoMovieCompilerSide) => read(pieceAt(played, "cart", second, side).place, second, side, 2);

/** Both sides of the begin of the second leg, where something moves. */
const sidesOf = (played: Played, readAt: typeof turnAt): ReturnType<typeof turnAt> => {
  const { second } = played.legs[1]!;
  const [left, right] = [readAt(played, second, "left"), readAt(played, second, "right")];
  near(right.value, left.value, 1e-9, "the value goes over the second");
  near(right.rate, left.rate, 1e-9, "the rate goes over the second");
  return left;
};

describe("A body that goes on when something is decided", (): void => {
  test("a joint that gets another target turns from the value and the rate that it has", (): void => {
    const played: Played = playInLegs(stage([half, until([turns("there", "end", 40)]), turns("back", "half way", 10, 1)]));
    assert.deepEqual(played.legs[1]!.bodies, ["arm"]);
    assert.ok(sidesOf(played, turnAt).rate > 1, "It was on its way.");
    near(turnAt(played, played.legs[1]!.second + 1, "left").value, 10, 0.06, "the new target");
  });

  test("a joint that nothing leads any more runs out and stays, and never beyond where it was going", (): void => {
    const played: Played = playInLegs(stage([half, until([turns("there", "end", 40)])]));
    const { value } = sidesOf(played, turnAt);
    const end = turnAt(played, 4, "left");
    near(end.rate, 0, 1e-9, "the rate at the end");
    assert.ok(value < end.value && end.value < 40, `${end.value} degrees at the end`);
  });

  test("a root whose way is broken off brakes in its direction and stays", (): void => {
    const drive: IAutoMovieStaging = stage([half]);
    const played: Played = playInLegs({
      ...drive, statements: drive.statements.map((one) => (one.type === "path" ? until([one]) : one)),
    });
    assert.deepEqual(played.legs[1]!.bodies, ["cart"]);
    const { value, rate } = sidesOf(played, wayAt);
    const end = wayAt(played, 4, "left");
    near(end.rate, 0, 1e-9, "the speed at the end");
    assert.ok(rate > 0 && value < end.value && end.value < 4, `${end.value} m at the end`);
  });
});
