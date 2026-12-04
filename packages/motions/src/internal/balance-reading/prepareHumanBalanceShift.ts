import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { HUMAN_BALANCE_RANGE } from "../../compose/internal/HUMAN_BALANCE_RANGE";
import { HUMAN_BALANCE_TOLERANCE } from "../../compose/internal/HUMAN_BALANCE_TOLERANCE";
import type { IHumanBalanceReadingReading } from "./IHumanBalanceReadingReading";
import { prepareHumanBalanceReading } from "./prepareHumanBalanceReading";

/*
 * The hips' backward shift that puts the whole-body centre of mass over the
 * base of support along the heading, the feet where they bear
 * (`readHumanFoot`): over its middle (`offset`), or a stated distance ahead
 * of it (`target`), as a lean holds the centre where the body stood.
 *
 * Where fitting changes support, a feasible endpoint brackets the first
 * supported shift to `TOLERANCE`. If the heel cannot bear, the forefoot
 * bears, and a missing crossing leaves the nearer endpoint for the audit.
 * Parameter body: The body.
 * Returns: The solve of the shift, metres, negative forward; 0 when the centre
 * lies inside the base no farther ahead than the target without one. It takes
 * the posture for a backward shift of the hips, metres (a negative shift moves
 * them forward), how far the search looks either way, hip heights (`RANGE`
 * when absent, and `REACH` for a posture whose hips do not start over the
 * feet), and how far ahead of the base's middle the centre is put, metres.
 * Without a target, it first keeps a supported posture or tries the nearest
 * boundary.
 */
export function prepareHumanBalanceShift(
  body: IAutoMovieMotionHumanBody,
): (
  build: (back: number) => IAutoMovieMotionHumanPosture,
  range?: number,
  target?: number,
) => number {
  const frames: IHumanPoseBones = preparePoseBones(body, [
    ...body.colliders.bones,
    ...humanFootBones(body).filter(
      (bone: AutoMovieHumanoidBone): boolean =>
        !body.colliders.bones.includes(bone),
    ),
  ]);
  const model: AutoMovieEngineKinematics.IPreparedMassModel =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel);
  // The unshifted posture is read on every bone and proposes a candidate where
  // no target is asked, a shifted one on the bones that bear.
  const unshifted: ReturnType<typeof prepareHumanBalanceReading> =
    prepareHumanBalanceReading(body, undefined, model, true);
  const unproposed: ReturnType<typeof prepareHumanBalanceReading> =
    prepareHumanBalanceReading(body, undefined, model, false);
  const shifted: ReturnType<typeof prepareHumanBalanceReading> =
    prepareHumanBalanceReading(body, frames, model, false);
  return (
    build: (back: number) => IAutoMovieMotionHumanPosture,
    range: number = HUMAN_BALANCE_RANGE,
    target?: number,
  ): number => {
    function at(back: number): IHumanBalanceReadingReading {
      return (
        back === 0 ? (target === undefined ? unshifted : unproposed) : shifted
      )(build(back));
    }
    const start: IHumanBalanceReadingReading = at(0);
    const span: number = range * body.measure.hipHeight;
    if (target === undefined && start.margin >= 0) return 0;
    function nearest(back: number): number {
      if (target !== undefined || at(back).margin <= 0) return back;
      return AutoMovieEngineMath.bracketedBisection(
        (current: number): boolean => at(current).margin < 0,
        0,
        back,
        HUMAN_BALANCE_TOLERANCE,
      );
    }
    if (start.candidate !== undefined && Math.abs(start.candidate) <= span) {
      const landed: IHumanBalanceReadingReading = at(start.candidate);
      if (landed.margin >= 0 && landed.flat === start.flat)
        return nearest(start.candidate);
    }
    // The shift from `from` the given way, within the range, at which
    // `error` is no longer positive: the bracket is the range's two ends,
    // and the crossing in it is refined to the tolerance, by the engine's
    // bracketed root for a continuous error (`bracketedRoot`, the Illinois
    // false position of Dowell and Jarratt 1971, superlinear and never
    // leaving the bracket, so a stretch where the error stops responding,
    // the planted legs at their range, costs steps and no divergence) and by
    // the engine's bisection (`bracketedBisection`) for a yes-or-no one. With no crossing in the range, the end
    // that comes nearer is returned.
    function prepareFirst(
      sign: number,
      error: (r: IHumanBalanceReadingReading) => number,
      smooth: boolean,
    ): (from: number) => IShiftFirst {
      return (from: number): IShiftFirst => {
        const near: number = error(at(from));
        if (near <= 0) return { found: true, back: from };
        const end: number = from + sign * span;
        const far: number = error(at(end));
        if (far > 0) return { found: false, back: far < near ? end : from };
        return {
          found: true,
          back: smooth
            ? AutoMovieEngineMath.bracketedRoot(
                (b: number): number => error(at(b)),
                from,
                end,
                HUMAN_BALANCE_TOLERANCE,
              )
            : AutoMovieEngineMath.bracketedBisection(
                (b: number): boolean => error(at(b)) > 0,
                from,
                end,
                HUMAN_BALANCE_TOLERANCE,
              ),
        };
      };
    }
    const goal: number = target ?? 0;
    function ahead(r: IHumanBalanceReadingReading): number {
      return r.offset - goal;
    }
    // Flat feet first: a heel the planted leg lifted is brought down by
    // moving the hips back; on flat feet a centre ahead of the target is
    // brought back to it, and one behind it is left while it lies inside.
    const lowered: (from: number) => IShiftFirst = prepareFirst(
      1,
      (r: IHumanBalanceReadingReading): number => (r.flat ? 0 : 1),
      false,
    );
    const backward: (from: number) => IShiftFirst = prepareFirst(
      1,
      ahead,
      true,
    );
    const forward: (from: number) => IShiftFirst = prepareFirst(
      -1,
      (r: IHumanBalanceReadingReading): number => -ahead(r),
      true,
    );
    const down: IShiftFirst = lowered(0);
    if (down.found) {
      const landed: IHumanBalanceReadingReading = at(down.back);
      if (ahead(landed) > 0) return nearest(backward(down.back).back);
      if (landed.margin > 0) return nearest(down.back);
    }
    // Otherwise the forefoot: the centre brought over its middle, back when
    // ahead of it, forward when outside behind it.
    if (ahead(start) > 0) return nearest(backward(0).back);
    if (start.margin > 0) return 0;
    return nearest(forward(0).back);
  };
}

/*
 * The record of `IShiftFirst`'s site.
 */
type IShiftFirst = { found: boolean; back: number };
