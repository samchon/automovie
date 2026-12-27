import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { ICarriedBases } from "./ICarriedBases";
import { carryBases } from "./carryBases";
import { prepareCarriage } from "./prepareCarriage";
import { layBase } from "./layBase";

const { distance, angle } = TRIAL_SETTING.tolerance;
const CART: number = 0;
const CRATE: number = 1;
const WHOLE = spanOf(atMoment("begin"), atMoment("end"));
const LOOKS: readonly number[] = [0, 0.7, 1.3, 2, 2.6, 3.3, 4];

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

const way = (id: string, body: string, from: string, within: IAutoMovieFrameReference, points: readonly IAutoMovieVector3[]): IAutoMovieStagingStatement => ({
  type: "path", id, during: spanOf(atMoment(from), atMoment("end")), pace: { type: "eased" },
  course: { type: "points", frame: onBody(body), in: within, attitude: { type: "free" }, points: points.map((place) => ({ place })) },
});

/** A base that shifts and turns a root while it goes, from a place `x` metres aside. */
const sways = (id: string, body: string, within?: IAutoMovieFrameReference, x: number = 0): IAutoMovieStagingStatement =>
  baseOf(id, body, WHOLE, [], {
    root: {
      ...(within === undefined ? {} : { in: within }),
      keys: [
        { at: atMoment("begin"), place: { position: { x, y: 0, z: 0 }, rotation: turnBy("y", 0) } },
        { at: atMoment("end"), place: { position: { x: x + 0.5, y: 0.2, z: -0.3 }, rotation: turnBy("y", 60) } },
      ],
    },
  });

/** The crate lies on the cart until the half and is led away then. */
const HANDED: readonly IAutoMovieStagingStatement[] = [
  meetAt("lies", spanOf(atMoment("begin"), atMoment("half")), onBody("cart", "top"), onBody("crate", "under")),
  way("leaves", "crate", "half", TRIAL_WORLD, [{ x: 0, y: 0.2, z: 2 }, { x: 3, y: 0.5, z: 1 }]),
];

type Place = readonly [x: number, y: number, z: number, angular: number];

/** Where a root is at some seconds, and how fast it turns about the vertical. */
const placesOf = (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[], body: number): readonly Place[] =>
  LOOKS.map((second) => {
    const { at: { position }, velocity }: IMoving = valueOf(frameMotion(timed, pieces, [{
      type: "fixed", body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    }], second, "left"))[0]!;
    return [position.x, position.y, position.z, velocity.angular.y];
  });

/** The same of a movement in which no base of this body is stated. */
const without = (statements: readonly IAutoMovieStagingStatement[], body: number): readonly Place[] =>
  withTimed(createDrive(statements), (timed) => placesOf(timed, valueOf(layBase(timed)).pieces, body));

const nearPlaces = (actual: readonly Place[], expected: readonly Place[]): void =>
  actual.forEach((place, look) =>
    place.forEach((value, axis) => near(value, expected[look]![axis]!, axis === 3 ? angle : 3 * distance, `${LOOKS[look]} s, number ${axis}`)),
  );

const entryOf = ({ carried }: ICarriedBases, body: number): readonly IAutoMovieResolvedPieces[] => carried.filter((one) => one.body === body);

describe("The ways on which the bases of roots lie", (): void => {
  test("one that is held first and led then has one way in the world, that of its movement without the base", (): void => {
    const [found, places] = withTimed(createDrive([...HANDED, sways("sways", "crate")]), (timed) => {
      const answer: ICarriedBases = valueOf(carryBases(timed));
      return [answer, placesOf(timed, answer.carried, CRATE)] as const;
    });
    const entries: readonly IAutoMovieResolvedPieces[] = entryOf(found, CRATE);
    assert.deepEqual(entries.map(({ holder, interval }) => ({ holder, interval })), [{ holder: -1, interval: { start: 0, end: 4 } }]);
    assert.equal(found.rounds, 0);
    nearPlaces(places, without(HANDED, CRATE));
  });

  test("a way beside a body that a base moves is known when that base is laid", (): void => {
    const beside: IAutoMovieStagingStatement = way("besides", "crate", "begin", onBody("box"), [{ x: -0.98, y: 0.2, z: 0 }, { x: 0, y: 2, z: 1 }]);
    const drives: readonly IAutoMovieStagingStatement[] = [beside, sways("moves", "box", TRIAL_WORLD, 1)];
    const expected: readonly Place[] = without(drives, CRATE);
    withTimed(createDrive([...drives, sways("sways", "crate")]), (timed) => {
      const { passes, staging, schedule } = timed;
      const first: ICarriedBases = valueOf(carryBases(timed));
      assert.equal(first.rounds, 1);
      const laid = valueOf(passes.layBase("first", { staging, schedule, carried: first.carried }));
      const second: ICarriedBases = valueOf(carryBases(timed, laid));
      nearPlaces(placesOf(timed, second.carried, CRATE), expected);
      const carry = prepareCarriage(timed);
      const known = valueOf(carry(laid));
      assert.deepEqual(known, second);
      const moved = laid.map((piece) => piece.body !== CART ? piece : {
        ...piece, still: Float64Array.of(1),
      });
      const next = valueOf(carry(moved));
      assert.equal(entryOf(next, CRATE)[0], entryOf(known, CRATE)[0]);
      const reset = valueOf(carry([]));
      assert.deepEqual(reset, first);
      assert.deepEqual(valueOf(carry(laid)), second);
    });
  });

  test("one that a way alone leads is given where a base states another root beside it", (): void => {
    withTimed(createDrive([sways("sways", "box", onBody("cart"))]), (timed) => {
      const answer: ICarriedBases = valueOf(carryBases(timed));
      assert.deepEqual(answer.carried.map(({ body }) => body), [CART]);
      nearPlaces(placesOf(timed, answer.carried, CART), without([], CART));
    });
  });

  test("a base in the world needs no way", (): void => {
    withTimed(createDrive([sways("sways", "box")]), (timed) =>
      assert.deepEqual(carryBases(timed), { success: true, value: { carried: [], rounds: 0 } }),
    );
  });
});
