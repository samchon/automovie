import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { ICurveWish } from "./ICurveWish";
import type { IMomentAsking } from "./IMomentAsking";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import { beginPlan } from "./beginPlan";
import { prepareAsking } from "./prepareAsking";
import { prepareGround } from "./prepareGround";
import { readCurveWishes } from "./readCurveWishes";
import { relaxCurves } from "./relaxCurves";
import { solveCurves } from "./solveCurves";
import { solveMoments } from "./solveMoments";
import { solvePlan } from "./solvePlan";

const TOLERANCE = 1e-3;
const REST: number = TOLERANCE / 8;

const moment = (second: number | null = null): IAutoMovieResolvedMoment => ({ statement: null, side: "at", second, between: null, shift: 0 });
const pass = (from: number, to: number, prefers: IAutoMovieResolvedDuration["prefers"]): IAutoMovieResolvedDuration =>
  ({ from, to, least: 0.01, most: Infinity, prefers, statement: { path: [`${from}-${to}`], passes: [] }, limit: null });

/** Lay a staging, and solve its network once with the wishes that were read there. */
function lay(moments: readonly IAutoMovieResolvedMoment[], durations: readonly IAutoMovieResolvedDuration[]): { readonly laid: Float64Array; readonly solved: Float64Array } {
  const props: AutoMovieKinematicsMomentTimes.IProps = { moments, durations, tolerance: TOLERANCE, events: [], wanted: [], cuts: [] };
  const ground: IMomentGround = prepareGround(props);
  const plan: IMomentPlan = beginPlan(props, ground);
  const curves: readonly ICurveWish[] = durations.flatMap(({ prefers, ...duration }, index): readonly ICurveWish[] =>
    prefers !== null && typeof prefers !== "number" && prefers.type === "curve" ? [{ ...duration, index, curve: prefers }] : []);
  const asking: IMomentAsking = prepareAsking(props, ground, plan);
  const laid: Float64Array = relaxCurves(props, ground, plan, asking, curves);
  const wanted = Array.from(readCurveWishes(curves, plan, laid), ([duration, seconds]) => ({ duration, seconds }));
  return { laid, solved: solvePlan({ ...props, wanted }, ground, plan, asking).seconds };
}

test("durations that nothing presses are laid where one solve puts them", (): void => {
  const count: number = 100;
  const prefers: IAutoMovieResolvedDuration.ICurve = {
    type: "curve", keys: [{ moment: 0, value: 1.2, rate: null }, { moment: 1, value: 0.6, rate: null }],
  };
  const { laid, solved } = lay(
    [moment(0), moment(90), ...Array.from({ length: count }, () => moment())],
    Array.from({ length: count }, (_, index) => pass(index === 0 ? 0 : index + 1, index + 2, prefers)),
  );
  laid.forEach((second, index) => { if (index !== 1) assert.ok(Math.abs(second - solved[index]) <= REST, `${index}`); });
});

test("the numbers of the moments do not decide which duration is laid first", (): void => {
  const prefers: IAutoMovieResolvedDuration.ICurve = {
    type: "curve", keys: [{ moment: 0, value: 1, rate: -0.1 }, { moment: 1, value: 0.5, rate: -0.1 }],
  };
  const { laid } = lay([moment(0), moment(5), moment(), moment(), moment()], [pass(3, 2, prefers), pass(4, 3, prefers), pass(0, 4, prefers)]);
  [0, 5, 2.71, 1.9, 1].forEach((second, index) => assert.ok(Math.abs(laid[index] - second) < TOLERANCE, `${index}`));
});

test("a moment that is counted back stands before the later one, and one at a share between its two", (): void => {
  const prefers: IAutoMovieResolvedDuration.ICurve = { type: "curve", keys: [{ moment: 0, value: 4, rate: null }] };
  const { laid } = lay(
    [moment(0), moment(), moment(), moment(), { ...moment(), between: { from: 0, to: 2, share: 0.25 } }],
    [pass(0, 2, prefers), { ...pass(2, 3, null), least: -Infinity, most: -1 }],
  );
  [0, 0, 4, 3, 1].forEach((second, index) => assert.ok(Math.abs(laid[index] - second) < TOLERANCE, `${index}`));
});

test("relaxCurves stops once an open curve key settles within tolerance/8 instead of chasing zero", (): void => {
  let keyReads: number = 0;
  const rawKeys: readonly IAutoMovieResolvedDuration.ICurve["keys"][number][] = [
    { moment: 0, value: 1, rate: 0 },
    { moment: 3, value: 1 + 1e-6, rate: 0 },
  ];
  const prefers: IAutoMovieResolvedDuration.ICurve = {
    type: "curve",
    get keys() {
      ++keyReads;
      return rawKeys;
    },
  };
  const moments = [moment(0), moment(10), moment(), moment()];
  const durations = [pass(0, 2, prefers), pass(2, 3, prefers)];
  const props: AutoMovieKinematicsMomentTimes.IProps = { moments, durations, tolerance: TOLERANCE, events: [], wanted: [], cuts: [] };
  const ground = prepareGround(props);
  const plan = beginPlan(props, ground);
  const asking = prepareAsking(props, ground, plan);
  const curves: readonly ICurveWish[] = durations.map(({ prefers: _, ...duration }, index) => ({ ...duration, index, curve: prefers }));
  keyReads = 0;
  const laid = relaxCurves(props, ground, plan, asking, curves);
  // Two curves read keys once to gather open key moments, then at most two laying sweeps (not three).
  assert.ok(keyReads <= 6, `expected <= 6 key reads (2 sweeps), got ${keyReads}`);
  const wanted = Array.from(readCurveWishes(curves, plan, laid), ([duration, seconds]) => ({ duration, seconds }));
  const solved = solvePlan({ ...props, wanted }, ground, plan, asking).seconds;
  laid.forEach((second, index) => assert.ok(Math.abs(second - solved[index]!) <= REST, `${index}`));
});

test("solveCurves bounds secant rounds by ceil(log2(initialMiss/tolerance)) instead of 53 significand bits", (): void => {
  // Moment 5 lies 3 s before moment 3. The jump from 2 to 1 creates an open miss of ~0.5 s; with tolerance = 0.2 s,
  // ceil(log2(0.5 / 0.2)) = 2 rounds, far below the old 53-round cap.
  let keyReads: number = 0;
  const rawKeys = [{ moment: 4, value: 2, rate: null }, { moment: 5, value: 1, rate: null }] as const;
  const curve: IAutoMovieResolvedDuration.ICurve = {
    type: "curve",
    get keys() {
      ++keyReads;
      return rawKeys;
    },
  };
  const moments = [moment(0), moment(10), moment(), moment(), moment(0.5), moment()];
  const durations: readonly IAutoMovieResolvedDuration[] = [
    { ...pass(0, 2, null), least: 2, most: 2 },
    pass(2, 3, curve),
    { ...pass(5, 3, null), least: 3, most: 3 },
  ];
  const props: AutoMovieKinematicsMomentTimes.IProps = { moments, durations, tolerance: 0.2, events: [], wanted: [], cuts: [] };
  const ground = prepareGround(props);
  const plan = beginPlan(props, ground);
  keyReads = 0;
  const solution = solveCurves(props, ground, plan);
  assert.ok(solution.told.some(({ kind }) => kind === "undecided"));
  // relaxCurves + 2 secant rounds (maxRounds = ceil(log2(initialMiss / 0.2)) = 2), far below 53 rounds.
  assert.ok(keyReads <= 24, `expected bounded secant reads <= 24, got ${keyReads}`);
});

test("solveMoments skips no-op cuts and keeps unaffected components frozen across sequential events", (): void => {
  const count: number = 12;
  // 12 independent segments ending at 0.2 s..2.4 s, each with a cut at 5 s (already finished before 5 s).
  const moments: IAutoMovieResolvedMoment[] = [
    moment(0),
    moment(10),
    moment(5),
    ...Array.from({ length: count }, (_, i) => moment(0.1 * (i + 1))),
    ...Array.from({ length: count }, () => moment()),
  ];
  const durations: IAutoMovieResolvedDuration[] = Array.from({ length: count }, (_, i) => ({
    ...pass(3 + i, 3 + count + i, null),
    least: 0.2,
    most: 0.2,
  }));
  const cuts = Array.from({ length: count }, (_, i) => ({
    moment: 2,
    from: 3 + i,
    to: 3 + count + i,
  }));
  let momentReads: number = 0;
  const counted = moments.map(
    (one) =>
      new Proxy(one, {
        get(target, prop, receiver) {
          if (prop === "between") ++momentReads;
          return Reflect.get(target, prop, receiver);
        },
      }),
  );
  const result = solveMoments({ moments: counted, durations, tolerance: TOLERANCE, events: [], wanted: [], cuts });
  assert.ok(result.success);
  for (let i: number = 0; i < count; ++i)
    assert.ok(Math.abs(result.value.seconds[3 + count + i]! - (0.1 * (i + 1) + 0.2)) < TOLERANCE);
  // Single solve (the no-op cut at 5 s must not trigger a second solveCurves pass).
  assert.ok(momentReads <= 3 * moments.length, `expected single solve pass, got ${momentReads} between reads`);

  // Independent future components stay exact when earlier events fire on component 0.
  const chainMoments: IAutoMovieResolvedMoment[] = [
    moment(0),
    moment(20),
    // 6 sequential events on track 0 (moments 2..7)
    ...Array.from({ length: 6 }, () => moment()),
    // 10 independent future tracks (pairs 8..27) starting after all events
    ...Array.from({ length: 20 }, () => moment()),
  ];
  const chainDurations: IAutoMovieResolvedDuration[] = [
    ...Array.from({ length: 10 }, (_, i) => ({
      ...pass(0, 8 + 2 * i, null),
      least: 10 + i * 0.1,
      most: 10 + i * 0.1,
    })),
    ...Array.from({ length: 10 }, (_, i) => ({
      ...pass(8 + 2 * i, 9 + 2 * i, null),
      least: 0.5,
      most: 0.5,
    })),
  ];
  const events = Array.from({ length: 6 }, (_, i) => ({ moment: 2 + i, second: 0.5 * (i + 1) }));
  const solvedEvents = solveMoments({ moments: chainMoments, durations: chainDurations, tolerance: TOLERANCE, events, wanted: [], cuts: [] });
  assert.ok(solvedEvents.success);
  for (let i: number = 0; i < 6; ++i)
    assert.equal(solvedEvents.value.seconds[2 + i], 0.5 * (i + 1));
  for (let i: number = 0; i < 10; ++i) {
    assert.ok(Math.abs(solvedEvents.value.seconds[8 + 2 * i]! - (10 + i * 0.1)) < TOLERANCE);
    assert.ok(Math.abs(solvedEvents.value.seconds[9 + 2 * i]! - (10.5 + i * 0.1)) < TOLERANCE);
  }
});
