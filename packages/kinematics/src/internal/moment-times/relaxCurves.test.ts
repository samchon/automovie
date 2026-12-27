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
