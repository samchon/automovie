import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring as Measuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";
import { prepareEarlier } from "./prepareEarlier";
import { preparePairTable } from "./preparePairTable";

/** Half of the time in which something goes aside and back, seconds. */
const HALF: number = 0.1;
const BOX: IAutoMovieRig = createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

/** One number that goes on evenly and leaves its way by an amount for a short time from a second on. */
function strays(from: number, rate: number, aside: number, second: number, end: number): readonly (readonly number[])[] {
  const [square, cube]: readonly number[] = [3 * aside / (HALF * HALF), -2 * aside / (HALF * HALF * HALF)];
  return [0, second, second + HALF, second + 2 * HALF].map((time, index) =>
    [from + rate * time + (index === 2 ? aside : 0), rate, index === 1 ? square! : index === 2 ? -square! : 0, index === 1 ? cube! : index === 2 ? -cube! : 0])
    .concat(end > 10 ? [[from + rate * 10, 0, 0, 0]] : []);
}

/** Knots of such a number. Behind the tenth second it stands. */
const knotsOf = (second: number, end: number): Float64Array =>
  Float64Array.from([0, second, second + HALF, second + 2 * HALF, ...new Set([10, end])]);

/** A box that passes a post at 0.35 m from middle to middle and goes nearer to it for a fifth of a second. */
function pass(aside: number, second: number, end: number = 10): Measuring.IMovement {
  const { staging, schedule, motion } = playStated({
    end, clearance: { margin: 0.1 }, statements: [],
    bodies: [{ id: "post", rig: BOX, fixed: true }, { id: "runner", rig: BOX, place: [-0.82, 0, 0.35] }],
  });
  const [x, z] = [strays(-0.82, 0.2, 0, second, end), strays(0.35, 0, aside, second, end)];
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times: knotsOf(second, end),
    coefficients: Float64Array.from(x.flatMap((own, index) => [...own, 0, 0, 0, 0, ...z[index]!])),
  };
  return {
    staging, schedule, pieces: viewPieces(staging, motion).map((one) => (one.body === 1 ? { ...one, place } : one)),
    prepared: acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) })),
  };
}

const wholeOf = ({ schedule }: Measuring.IMovement): readonly Measuring.ISpan[] =>
  [{ body: 1, interval: { start: schedule.seconds[0]!, end: schedule.seconds[1]! } }];

/** The times over which pairs are still asked behind an earlier look. */
function askBehind(movement: Measuring.IMovement, last: Measuring.ILast | null): readonly IAutoMovieMotionInterval[] {
  const { during, times } = preparePairTable(openContext(movement), movement.prepared.rules);
  const earlier = prepareEarlier({ ...movement, last });
  return times.flatMap((time) => {
    const { units, lawOf } = during(time);
    return units.flatMap((a, index) => units.slice(index + 1).flatMap((b) => {
      const law = lawOf(a, b);
      if (law === null || typeof law === "string") return [];
      const known = earlier(a, b, law, time);
      return known === null ? [time] : "whole" in known ? [] : [known.changed];
    }));
  });
}

/** Measure a movement, also behind another one, and tell over which times pairs were asked. */
function measure(movement: Measuring.IMovement, before: Measuring.IMovement | null = null): {
  readonly asked: readonly IAutoMovieMotionInterval[];
  readonly found: readonly Measuring.IMeasured[];
} {
  const last: Measuring.ILast | null = before && {
    schedule: before.schedule, pieces: before.pieces, moving: wholeOf(before), later: [], measured: measure(before).found,
  };
  return {
    asked: askBehind(movement, last),
    found: acceptStaged(measureClearances({ ...movement, moving: wholeOf(movement), later: [], last })),
  };
}

const isNear = (a: number, b: number, error: number): void => assert.ok(Math.abs(a - b) <= error, `${a} is not ${b}`);

describe("What is known of a pair from an earlier look", (): void => {
  test("is proven again only over the time in which one of both moves otherwise", (): void => {
    const [before, now] = [pass(0, 4), pass(-0.02, 4)];
    const cold = measure(now);
    const warm = measure(now, before);
    assert.deepEqual(cold.asked.map(({ start, end }) => [start, end]), [[0, 10]]);
    assert.equal(warm.asked.length, 1);
    isNear(warm.asked[0]!.start, 4, 1e-12);
    isNear(warm.asked[0]!.end, 4 + 2 * HALF, 1e-12);
    // The answer is that of a first look, with a distance that is never larger than the true one.
    const answersOf = (found: readonly Measuring.IMeasured[]) =>
      found.map(({ clearance: { a, answer, b, interval } }) => ({ a, answer, b, interval }));
    assert.deepEqual(answersOf(warm.found), answersOf(cold.found));
    assert.deepEqual(warm.found.map(({ clearance }) => clearance.answer), ["clear"]);
    const least: number = warm.found[0]!.clearance.least!;
    assert.ok(least <= 0.13 + 1e-9 && least > 0.1, `${least}`);
  });

  test("a pair that comes too near is found with the seconds of a first look", (): void => {
    const [before, now] = [pass(0, 4), pass(-0.1, 4)];
    const [cold, warm] = [measure(now).found, measure(now, before).found];
    assert.deepEqual(warm.map(({ clearance }) => clearance.answer), ["below"]);
    assert.deepEqual(cold.map(({ clearance }) => clearance.answer), ["below"]);
    const [a, b] = [cold[0]!.clearance, warm[0]!.clearance];
    isNear(a.interval.start, b.interval.start, 0.001);
    isNear(a.interval.end, b.interval.end, 0.001);
    isNear(a.least!, b.least!, 0.001);
    // Nothing was clear all the time there, so the way back is proven as a whole.
    assert.deepEqual(measure(before, now).asked.map(({ start, end }) => [start, end]), [[0, 10]]);
  });

  test("stands before the first second that is another one, however long the movement is then", (): void => {
    const [before, now] = [pass(-0.02, 4), pass(-0.02, 4, 12)];
    const { asked, found } = measure(now, before);
    assert.deepEqual(asked.map(({ start, end }) => [start, end]), [[10, 12]]);
    assert.deepEqual(found.map(({ clearance: { answer, interval } }) => [answer, interval]), [["clear", { start: 0, end: 12 }]]);
  });

  test("two links of one body are proven again where a joint between them moves otherwise, wherever the body goes", (): void => {
    const during = { type: "interval", from: { type: "instant", id: "start" }, to: null } as const;
    const side = (part: string) => ({ bodies: ["one"], only: [{ body: "one", part }] });
    const { staging, schedule, motion } = playStated({
      end: 10, bodies: [{ id: "one", rig: TWO_LEGGED_RIG }],
      statements: [
        { type: "meeting", id: "shanks", during, a: side("left-shank"), b: side("right-shank"), law: { type: "clear", margin: 0.001 } },
        { type: "meeting", id: "arms", during, a: side("right-shank"), b: side("forearm"), law: { type: "clear", margin: 0.001 } },
      ],
    });
    const prepared = acceptStaged(Measuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
    const { coordinates } = staging.bodies[0]!.rig;
    const knee: number = coordinates.findIndex(({ of }) => of === "left-shank");
    /** The left knee bends by some degrees more at the fourth second, and the whole body goes along by a rate. */
    const movement = (bend: number, rate: number): Measuring.IMovement => ({
      staging, schedule, prepared,
      pieces: viewPieces(staging, motion).map((one): IAutoMovieResolvedPieces => ({
        ...one,
        place: { kind: "place", width: 3, times: Float64Array.of(0, 10), coefficients: Float64Array.of(0, rate, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) },
        coordinates: one.coordinates.map((curve, coordinate) => (coordinate !== knee ? curve : {
          kind: "scalar", width: 1, times: knotsOf(4, 10), coefficients: Float64Array.from(strays(20, 0, bend, 4, 10).flat()),
        })),
      })),
    });
    const wide = { moving: [{ body: 0, interval: { start: 0, end: 10 } }], later: [] };
    const before: Measuring.IMovement = movement(0, 0);
    const known = acceptStaged(measureClearances({ ...before, ...wide, last: null }));
    assert.deepEqual(known.map(({ clearance }) => clearance.answer), ["clear", "clear"]);
    const last: Measuring.ILast = { schedule, pieces: before.pieces, ...wide, measured: known };
    assert.deepEqual(askBehind(movement(0, 0.5), last), []);
    const bent = askBehind(movement(5, 0.5), last);
    assert.equal(bent.length, 1);
    isNear(bent[0]!.start, 4, 1e-12);
    isNear(bent[0]!.end, 4 + 2 * HALF, 1e-12);
  });
});
