import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPose,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { readPose } from "../frame-moving/readPose";
import { layBase } from "../root-carrying/layBase";
import { leadTargets } from "../target-solving/leadTargets";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createCartRig } from "../test/trial/createCartRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { foldAll } from "./foldAll";
import { playMovement } from "./playMovement";

const RADIUS: number = 0.25;
const CART: number = 1;
const OPEN = { type: "open" } as const;
const FREE: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };
const placeAt = (z: number) => ({ position: { x: 0, y: RADIUS, z }, rotation: TRIAL_ORIGIN.rotation });

/** A cart that goes 2 m in 4 seconds, with its wheel on the ground until the half. */
const stage = (more: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
  bodies: [placeGround(), placeBody("cart", createCartRig("cart", [{ id: "rear" }]), { place: placeAt(0) })],
  statements: [
    momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
    baseOf("travels", "cart", spanOf(atMoment("begin"), atMoment("end")), [], {
      root: { in: TRIAL_WORLD, keys: [{ at: atMoment("begin"), place: placeAt(0) }, { at: atMoment("end"), place: placeAt(2) }] },
    }),
    {
      type: "relation", id: "rolls", during: spanOf(atMoment("begin"), atMoment("half")),
      a: onBody("ground", "floor"), b: onBody("cart", "rearTread"), meet: "surfaces", hold: FREE,
    },
    ...more,
  ],
});

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};
const begin = (timed: ITimed): IMovement => ({ ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] });

/** The turn of the wheel and the place of the cart along its way. */
const cartAt = ({ passes, staging }: ITimed, { pieces }: IMovement, second: number): readonly [turn: number, way: number] => {
  const { bodies }: IAutoMovieResolvedPose = valueOf(readPose({ passes, staging, pieces, bodies: [CART], second, side: "left" }));
  return [bodies[0]!.values[0]!, bodies[0]!.root.position.z];
};

describe("The movement as it is played", (): void => {
  const degrees = (way: number): number => ((way / RADIUS) * 180) / Math.PI;
  /** Degrees by which a way of two tolerances turns the wheel. */
  const slack: number = 2 * degrees(TRIAL_SETTING.tolerance.distance);

  test("a wheel turns by the way that is played, also when it is laid again", (): void => {
    withTimed(stage([]), (timed) => {
      const laid: IMovement = begin(timed);
      const again: IMovement = valueOf(playMovement(timed, laid));
      for (const movement of [laid, again, valueOf(playMovement(timed, again))])
        for (const second of [1, 2, 3]) {
          const [turn, way] = cartAt(timed, movement, second);
          // After release the wheel keeps the middle speed of the eased 2 m path.
          const distance: number = second <= 2 ? way : 1 + (second - 2) * (1.5 * 2 / 4);
          near(turn, degrees(distance), slack, `the turn at ${second} s`);
        }
      assert.deepEqual(again.slips, []);
    });
  });

  test("a wish takes the wheel over behind the touch, from the turn that is there", (): void => {
    const wanted: number = 720;
    const wish = goalOnValue({ id: "shows", at: atMoment("end"), body: "cart", of: "rearHub", axis: "turn", value: wanted, spread: 0 });
    withTimed(stage([wish]), (timed) => {
      const start: IMovement = begin(timed);
      const step: number = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === CART));
      const { movement } = leadTargets(timed, start, step);
      const [, way] = cartAt(timed, movement, 2);
      near(cartAt(timed, movement, 1)[0], cartAt(timed, start, 1)[0], slack, "the turn while it touches");
      near(cartAt(timed, movement, 2)[0], degrees(way), slack, "the turn at the last touch");
      near(cartAt(timed, movement, 4)[0], wanted, slack, "the turn that is wanted");
      assert.deepEqual(movement.slips, []);
    });
  });

  test("resumed post-correction pieces do not fold prior root corrections a second time", (): void => {
    withTimed(stage([]), (timed) => {
      const start: IMovement = begin(timed);
      const halfMoment: number = timed.schedule.seconds.findIndex((s) => s === 2);
      const resumedTimed: ITimed = { ...timed, begin: halfMoment };
      const firstHolder: number = start.pieces.find(
        ({ body, interval }) => body === CART && interval.start === 0,
      )!.holder;
      const priorCorrection = {
        body: CART,
        interval: { start: 0, end: 2 },
        holder: firstHolder,
        place: standCurve("place", [0, 0, 0.25], { start: 0, end: 2 }),
        attitude: standCurve("attitude", [0, 0, 0, 0], { start: 0, end: 2 }),
        coordinates: [null],
        still: start.stated[CART]!.still,
      };
      const firstLeg: IMovement = valueOf(
        playMovement(timed, { ...start, corrections: [priorCorrection] }),
      );
      const beforeResumed: number = cartAt(timed, firstLeg, 2)[1];
      const secondLeg: IMovement = valueOf(
        playMovement(resumedTimed, {
          ...firstLeg,
          made: undefined,
          resumed: firstLeg.pieces,
        }),
      );
      const afterResumed: number = cartAt(resumedTimed, secondLeg, 2)[1];
      near(afterResumed, beforeResumed, 1e-6, "prior root correction counted once at resumed boundary");
      const ended = { ...timed, begin: timed.schedule.seconds.indexOf(4) };
      const restored = valueOf(playMovement(ended, { ...firstLeg, resumed: firstLeg.pieces }));
      const replaced = valueOf(playMovement(ended, { ...restored, resumed: start.pieces }));
      const cleared = valueOf(playMovement(ended, { ...restored, resumed: undefined }));
      for (const current of [restored, replaced, cleared]) {
        const fresh = valueOf(playMovement(ended, { ...current, made: undefined }));
        assert.deepEqual(current.made!.carried.pieces, fresh.made!.carried.pieces);
        assert.deepEqual(cartAt(ended, current, 2), cartAt(ended, fresh, 2));
      }
      near(cartAt(ended, replaced, 2)[1], cartAt(timed, start, 2)[1], 1e-6, "the replacement supplies its own root");
      near(cartAt(ended, cleared, 2)[1], beforeResumed, 1e-6, "without a restored piece the correction applies again");
    });
  });
});

test.each([32, 64])("%i disjoint corrections in shuffled order share a single fold", (count) => {
  withTimed(stage([]), (timed) => {
    let visits = 0;
    const changes = Array.from({ length: count }, (_, i) => {
      const start = ((i * 17) % count) / count;
      const interval = { start, end: start + 1 / count };
      return {
        body: CART, get interval() { ++visits; return interval; },
        holder: -1, still: Float64Array.of(0), place: null, attitude: null,
        coordinates: [standCurve("scalar", [i + 1], interval)],
      };
    });
    let calls = 0;
    valueOf(foldAll({ ...timed, passes: {
      ...timed.passes, foldMotion: ({ corrections, pieces }) => {
        ++calls;
        assert.deepEqual(corrections, changes);
        return { success: true, value: pieces };
      },
    } }, [], changes));
    assert.equal(calls, 1);
    assert.ok(visits <= 4 * count, String(visits));
  });
});

test("a chain of overlapping corrections keeps the order of every pair", () => {
  withTimed(stage([]), (timed) => {
    const piece = (start: number, end: number, turn: number) => {
      const interval = { start, end };
      return {
        body: CART, interval, holder: -1, still: Float64Array.of(0),
        place: null, attitude: null, coordinates: [standCurve("scalar", [turn], interval)],
      };
    };
    const base = [piece(0, 4, 0)];
    const changes = [piece(0, 2, 1), piece(1, 3, 2), piece(2, 4, 3)];
    const calls: number[][] = [];
    const folded = valueOf(foldAll({ ...timed, passes: {
      ...timed.passes, foldMotion: (props) => {
        calls.push(props.corrections.map((one) => one.interval.start));
        return timed.passes.foldMotion(props);
      },
    } }, base, changes));
    assert.deepEqual(calls, [[0], [1], [2]]);
    let expected: typeof folded = base;
    for (const one of changes) expected = valueOf(foldAll(timed, expected, [one]));
    assert.deepEqual(folded, expected);
  });
});

test("ten finished pieces reach the next leg unchanged and only the last piece reaches the fold", (): void => {
  withTimed(stage([]), (timed) => {
    const pieces = Array.from({ length: 11 }, (_, start) => {
      const interval = { start, end: start + 1 };
      return {
        body: CART, interval, holder: -1, still: Float64Array.of(0),
        place: standCurve("place", [0, 0, start], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [standCurve("scalar", [0], interval)],
      };
    });
    const correction = { ...pieces[10]!, place: null, attitude: null, coordinates: [standCurve("scalar", [1], pieces[10]!.interval)] };
    const calls: number[][] = [];
    const folded = valueOf(foldAll({ ...timed, passes: {
      ...timed.passes, foldMotion: (props) => {
        calls.push(props.pieces.map((piece) => piece.interval.start));
        return timed.passes.foldMotion(props);
      },
    } }, pieces, [correction], new Set(pieces.slice(0, 10))));
    assert.deepEqual(calls, [[10]]);
    assert.equal(folded.length, 11);
    for (let index = 0; index < 10; ++index) assert.equal(folded[index], pieces[index]);
    assert.deepEqual(folded[10], valueOf(foldAll(timed, [pieces[10]!], [correction]))[0]);
  });
});
