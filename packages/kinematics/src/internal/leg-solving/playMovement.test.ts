import type {
  IAutoMovieDirections,
  IAutoMovieResolvedPieces,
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
import { createBlockRig } from "../test/trial/createBlockRig";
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
import { finishMovement } from "./finishMovement";
import { playMovement } from "./playMovement";
import { resumeMovement } from "./resumeMovement";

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

test("overlapping root corrections crossing a resume are clipped and folded once", (): void => {
  const rig = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const at = (z: number) => ({ position: { x: 0, y: 0, z }, rotation: TRIAL_ORIGIN.rotation });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "overlap", end: atMoment("end"),
    bodies: [placeBody("cart", rig, { place: at(0) })],
    statements: [
      momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
      {
        type: "path", id: "glide", during: spanOf(atMoment("begin"), atMoment("half")), pace: { type: "eased" },
        course: {
          type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
        },
      },
      baseOf("travels", "cart", spanOf(atMoment("half"), atMoment("end")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("half"), place: at(1) }, { at: atMoment("end"), place: at(2) }] },
      }),
    ],
  };
  withTimed(staging, (timed) => {
    const cart = 0;
    const laid: IMovement = begin(timed);
    const base = laid.stated.find((one) => one.body === cart)!;
    const holder = laid.pieces.find(({ body, interval }) => body === cart && interval.start === 0)!.holder;
    const correction = (start: number, end: number, dy: number) => {
      const interval = { start, end };
      return {
        body: cart,
        interval,
        holder,
        place: standCurve("place", [0, dy, 0], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
        coordinates: [null],
        still: base.still,
      };
    };
    const corrections = [
      correction(0, 2, 0.25),
      correction(1, 3, 0.5),
      correction(1.5, 2.5, 0.75),
    ];
    const readY = (pieces: readonly IAutoMovieResolvedPieces[], second: number, side: "left" | "right") => {
      const pose = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [cart], second, side }));
      const body = pose.bodies[0]!;
      assert.ok(body.velocity !== null);
      return { value: body.root.position.y, rate: body.velocity.linear.y };
    };
    const active = (one: ReturnType<typeof correction>, second: number, side: "left" | "right"): boolean =>
      side === "left"
        ? one.interval.start < second && second <= one.interval.end
        : one.interval.start <= second && second < one.interval.end;
    const offset = (second: number, side: "left" | "right"): number =>
      corrections.reduce((sum, one) => sum + (active(one, second, side) ? one.place.coefficients[4]! : 0), 0);
    const seconds = [0.5, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5];
    // Uncut: the folded sum and its rate at endpoints and inside the overlaps.
    const uncut = valueOf(playMovement(timed, { ...laid, corrections }));
    for (const second of seconds)
      for (const side of ["left", "right"] as const) {
        const one = readY(uncut.pieces, second, side);
        const own = readY(laid.pieces, second, side);
        near(one.value, own.value + offset(second, side), 1e-9, `uncut value at ${second} s ${side}`);
        near(one.rate, own.rate, 1e-9, `uncut rate at ${second} s ${side}`);
      }
    // Finish at 2 and resume: exact prefix, continuous handoff and independently expected run-out.
    const bodies = new Set([cart]);
    const finished = finishMovement(uncut, bodies, 2);
    const resumedTimed: ITimed = { ...timed, begin: timed.schedule.seconds.indexOf(2) };
    const resumed = valueOf(resumeMovement(resumedTimed, laid, { bodies, finished, loose: [] }));
    for (const second of [0.5, 1, 1.25, 1.5, 1.75])
      for (const side of ["left", "right"] as const)
        assert.deepEqual(readY(resumed.pieces, second, side), readY(finished.pieces, second, side));
    assert.deepEqual(readY(resumed.pieces, 2, "left"), readY(finished.pieces, 2, "left"));
    const left = readY(resumed.pieces, 2, "left");
    const right = readY(resumed.pieces, 2, "right");
    near(right.value, left.value, 1e-9, "the value goes over the resume");
    near(right.rate, left.rate, 1e-9, "the rate goes over the resume");
    const runOutValue = (second: number): number => {
      const s = (second - 2) / 2;
      return 1.5 * (1 - 3 * s * s + 2 * s * s * s);
    };
    const runOutRate = (second: number): number => {
      const s = (second - 2) / 2;
      return (1.5 / 2) * (-6 * s + 6 * s * s);
    };
    for (const second of [2.25, 2.5, 2.75, 3, 3.5, 4]) {
      const one = readY(resumed.pieces, second, "left");
      const own = readY(laid.pieces, second, "left");
      near(one.value, own.value + runOutValue(second), 1e-9, `run-out value at ${second} s`);
      near(one.rate, own.rate + runOutRate(second), 1e-9, `run-out rate at ${second} s`);
    }
    // The original tails no longer apply.
    assert.ok(Math.abs(runOutValue(2.75) - 0.5) > TRIAL_SETTING.tolerance.distance);
    // Crossing root corrections passed directly with a restored prefix: only uncovered intervals contribute.
    const recorded: { readonly pieces: readonly IAutoMovieResolvedPieces[]; readonly corrections: readonly IAutoMovieResolvedPieces[] }[] = [];
    const withFold = {
      ...resumedTimed.passes,
      foldMotion: (props: Parameters<ITimed["passes"]["foldMotion"]>[0]) => {
        recorded.push({ pieces: props.pieces, corrections: props.corrections });
        return resumedTimed.passes.foldMotion(props);
      },
    };
    const restored = valueOf(playMovement(
      { ...resumedTimed, passes: withFold },
      { ...laid, made: undefined, resumed: finished.pieces, corrections },
    ));
    const rootFolds = recorded.filter(({ pieces }) => pieces.some((one) => one.place !== null));
    assert.ok(rootFolds.length > 0);
    for (const fold of rootFolds) {
      for (const one of fold.pieces)
        assert.ok(one.interval.end > 2, `fully restored root piece ${one.interval.start}-${one.interval.end} reached the fold`);
      for (const one of fold.corrections)
        assert.ok(one.interval.start >= 2, `covered correction ${one.interval.start}-${one.interval.end} reached the outer fold`);
    }
    assert.ok(rootFolds.some(({ pieces }) => pieces.some((one) => one.interval.end > 2)));
    for (const second of seconds)
      for (const side of ["left", "right"] as const)
        near(readY(restored.pieces, second, side).value, readY(uncut.pieces, second, side).value, 1e-9, `restored value at ${second} s ${side}`);
    // Control without restoration or made cache submits covered work and gives the same unchanged base.
    const plainRecorded: { readonly pieces: readonly IAutoMovieResolvedPieces[]; readonly corrections: readonly IAutoMovieResolvedPieces[] }[] = [];
    const plain = valueOf(playMovement(
      {
        ...resumedTimed,
        passes: {
          ...resumedTimed.passes,
          foldMotion: (props: Parameters<ITimed["passes"]["foldMotion"]>[0]) => {
            plainRecorded.push({ pieces: props.pieces, corrections: props.corrections });
            return resumedTimed.passes.foldMotion(props);
          },
        },
      },
      { ...laid, made: undefined, corrections },
    ));
    const covered = plainRecorded.flatMap(({ pieces, corrections }) => [
      ...pieces.filter((one) => one.interval.start < 2),
      ...corrections.filter((one) => one.interval.start < 2),
    ]);
    assert.ok(covered.length > 0, "the control without restoration submits covered work");
    for (const second of seconds)
      for (const side of ["left", "right"] as const)
        near(readY(plain.pieces, second, side).value, readY(restored.pieces, second, side).value, 1e-9, `control value at ${second} s ${side}`);
  });
});
