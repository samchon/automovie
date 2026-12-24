import type { IAutoMovieFrameReference, IAutoMovieResolvedPieces, IAutoMovieStagingGoal, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { timeStaging } from "../test/trial/timeStaging";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import type { IMovement } from "./IMovement";
import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import type { ITimed } from "./ITimed";
import { changedBodies } from "./changedBodies";
import { finishMovement } from "./finishMovement";
import { orderKept } from "./orderKept";

/** The box goes to a place in a frame after two seconds. */
const reaches = (x: number, within: IAutoMovieFrameReference = TRIAL_WORLD): IAutoMovieStagingGoal => {
  const goal: IAutoMovieStagingGoal = goalOnPlace("reaches", atMoment("half"), onBody("box"), { x, y: 0, z: 1 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
};

/** The drive with some statements, where the cart ends as many metres along its way. */
const play = (statements: readonly IAutoMovieStagingStatement[], metres: number = 4): ITimed => {
  const drive = createDrive(statements);
  return timeStaging({
    ...drive,
    statements: drive.statements.map((one) =>
      one.type === "path" && one.course.type === "points"
        ? { ...one, course: { ...one.course, points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: metres } }] } }
        : one,
    ),
  });
};
const changed = (before: ITimed, after: ITimed, second: number, tracked: readonly number[] = []): readonly string[] =>
  [...changedBodies({ before, after, second, tracked })].sort();

describe("The bodies that a decision concerns", (): void => {
  test("one whose wish is another one begins anew, and the others go on", (): void => {
    assert.deepEqual(changed(play([reaches(1)]), play([reaches(2)]), 1), ["box"]);
  });

  test("a statement that comes or goes concerns its body as long as it lies behind the second", (): void => {
    const [without, whole] = [play([]), play([reaches(2)])];
    assert.deepEqual(changed(without, whole, 1), ["box"]);
    assert.deepEqual(changed(whole, without, 1), ["box"]);
    assert.deepEqual(changed(without, whole, 3), []);
  });

  test("numbers that move and a moment that nobody uses concern nobody", (): void => {
    assert.deepEqual(changed(play([reaches(1)]), play([momentAt("unused", 3), reaches(1)]), 1), []);
  });

  test("who reads a body that changes begins anew too", (): void => {
    const follows = reaches(1, onBody("cart"));
    assert.deepEqual(changed(play([follows]), play([follows], 3), 1), ["box", "cart"]);
    assert.deepEqual(changed(play([reaches(1)]), play([reaches(1)], 3), 1), ["cart"]);
  });

  test("a frame of another movement counts when that has changed", (): void => {
    const plan = play([reaches(1)]);
    assert.deepEqual(changed(plan, plan, 1, [plan.staging.statements.length - 1]), ["box"]);
  });

  test("one that begins anew for another reason takes along what is worked out together with it", (): void => {
    const plan = play([reaches(1)]);
    const begins = (together: readonly (readonly string[])[], begun: readonly string[] = ["box"]): readonly string[] =>
      [...changedBodies({ before: plan, after: plan, second: 1, tracked: [], begun, together })].sort();
    assert.deepEqual([begins([]), begins([["box", "crate"]]), begins([["box", "crate"]], [])], [["box"], ["box", "crate"], []]);
    // A group reaches as far as the groups of its members.
    assert.deepEqual(begins([["cart", "crate"], ["box", "crate"]]), ["box", "cart", "crate"]);
  });

  test("nothing has to be known first where nothing is kept", (): void => {
    assert.deepEqual(orderKept(play([reaches(1)])), { success: true, value: [] });
  });
});

describe("The movement that is finished at a second", (): void => {
  /** One coordinate that rises by a metre each second. */
  const pieces = (body: number, start: number, end: number): IAutoMovieResolvedPieces => ({
    body, interval: { start, end }, holder: -1, place: null, attitude: null, still: Float64Array.of(start),
    coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(start, 1, 0, 0) }],
  });
  const all: readonly IAutoMovieResolvedPieces[] = [pieces(0, 0, 1), pieces(0, 1, 3), pieces(0, 3, 4), pieces(1, 0, 4)];
  const mass = { phase: 0, mass: 1, centre: { kind: "place", width: 3, times: Float64Array.of(0, 4), coefficients: new Float64Array(12) }, load: null } as const;
  const movement: IMovement = {
    stated: all, corrections: all, raised: all, moved: [], pieces: all, led: [{ body: 0, interval: { start: 0, end: 4 } }, { body: 1, interval: { start: 0, end: 4 } }],
    masses: [{ ...mass, bodies: Int32Array.of(0, 1), interval: { start: 1, end: 4 } }, { ...mass, bodies: Int32Array.of(1), interval: { start: 0, end: 4 } }],
    added: { statements: [], seconds: new Float64Array(0), below: [], follows: [], pieces: [], parts: [], tolerances: [], frames: [], findings: [] },
    taken: [{ body: 0, coordinate: 0, second: 1 }, { body: 0, coordinate: 0, second: 3 }, { body: 1, coordinate: 0, second: 3 }], slips: [], runs: [], outside: EMPTY_OUTSIDE,
  };

  test("each layer of the bodies ends there without another value, and the others go on", (): void => {
    const finished = finishMovement(movement, new Set([0]), 2);
    for (const layer of [finished.stated, finished.corrections, finished.raised, finished.pieces]) {
      assert.deepEqual(layer.map(({ body, interval }) => [body, interval.start, interval.end]), [[0, 0, 1], [0, 1, 2], [1, 0, 4]]);
      assert.deepEqual([layer[0], layer[2]], [all[0], all[3]]);
      assert.deepEqual(layer[1]!.coordinates[0]!.coefficients, Float64Array.of(1, 1, 0, 0));
    }
    assert.deepEqual(finished.led.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.masses.map(({ interval }) => interval.end), [2, 4]);
    assert.deepEqual(finished.taken, [movement.taken[0], movement.taken[2]]);
    assert.equal(finished.added, movement.added);
  });

  test("a leg without length keeps nothing of them", (): void => {
    assert.deepEqual(finishMovement(movement, new Set([0]), 0).pieces, [all[3]]);
  });
});
