import { AutoMovieEngineKinematics, AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { readHumanBalanceReading } from "./readHumanBalanceReading";
import type { IHumanBalanceReadingReading } from "./IHumanBalanceReadingReading";
import { humanFootBones } from "../../posture/internal/humanFootBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { humanColliderBones } from "../../posture/internal/HumanColliderPlacement";
import { HUMAN_BALANCE_RANGE } from "./HUMAN_BALANCE_RANGE";
import { HUMAN_BALANCE_TOLERANCE } from "./HUMAN_BALANCE_TOLERANCE";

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
 * Parameter build: The posture for a backward shift of the hips, metres; a
 * negative shift moves them forward.
 * Parameter range: How far the search looks either way, hip heights; `RANGE` when
 * absent, and `REACH` for a posture whose hips do not start over the feet.
 * Parameter target: How far ahead of the base's middle the centre is put, metres.
 * Without a target, first keep a supported posture or try the nearest
 * boundary.
 * Returns: The shift, metres, negative forward; 0 when the centre lies inside
 * the base no farther ahead than the target without one.
 */
export function humanBalanceShift(
  body: IAutoMovieMotionHumanBody,
  build: (back: number) => IAutoMovieMotionHumanPosture,
  range: number = HUMAN_BALANCE_RANGE,
  target?: number,
): number {
  // Each shift is read once within a call: the searches below revisit
  // their brackets' ends.
  const read0: Map<number, IHumanBalanceReadingReading> = new Map();
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    body.projection;
  let frames: IHumanPoseBones | undefined;
  const model: AutoMovieEngineKinematics.IPreparedMassModel =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel);
  function mass(): AutoMovieEngineKinematics.IPreparedMassModel {
    return model;
  }
  function at(back: number): IHumanBalanceReadingReading {
    let r: IHumanBalanceReadingReading | undefined = read0.get(back);
    if (r === undefined) {
      r = readHumanBalanceReading(
        body,
        build(back),
        resolution,
        projection,
        frames,
        mass,
        back === 0 && target === undefined,
      );
      if (frames === undefined)
        frames = preparePoseBones(
          body,
          new Set([...humanColliderBones(body), ...humanFootBones(body)]),
        );
      read0.set(back, r);
    }
    return r;
  }
  try {
    const start: IHumanBalanceReadingReading = at(0);
    const span: number = range * body.measure.hipHeight;
    if (target === undefined && start.margin >= 0) return 0;
    function nearest(back: number): number {
      if (target !== undefined || at(back).margin <= 0) return back;
      let supported: number = back;
      AutoMovieEngineMath.bracketedBisection(
        (current: number): boolean => {
          if (at(current).margin < 0) return true;
          supported = current;
          return false;
        },
        0,
        back,
        HUMAN_BALANCE_TOLERANCE,
      );
      return supported;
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
    function first(
      from: number,
      sign: number,
      error: (r: IHumanBalanceReadingReading) => number,
      smooth: boolean,
    ): IShiftFirst {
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
    }
    function ahead(r: IHumanBalanceReadingReading): number {
      return r.offset - (target ?? 0);
    }
    // Flat feet first: a heel the planted leg lifted is brought down by
    // moving the hips back; on flat feet a centre ahead of the target is
    // brought back to it, and one behind it is left while it lies inside.
    const down: IShiftDown = first(
      0,
      1,
      (r: IHumanBalanceReadingReading): number => (r.flat ? 0 : 1),
      false,
    );
    if (down.found) {
      const landed: IHumanBalanceReadingReading = at(down.back);
      if (ahead(landed) > 0)
        return nearest(first(down.back, 1, ahead, true).back);
      if (landed.margin > 0) return nearest(down.back);
    }
    // Otherwise the forefoot: the centre brought over its middle, back when
    // ahead of it, forward when outside behind it.
    if (ahead(start) > 0) return nearest(first(0, 1, ahead, true).back);
    if (start.margin > 0) return 0;
    return nearest(
      first(
        0,
        -1,
        (r: IHumanBalanceReadingReading): number => -ahead(r),
        true,
      ).back,
    );
  } finally {
    if (model !== undefined)
      AutoMovieEngineKinematics.releaseAutoMovieMassModel(model);
  }
}

/*
 * The record of `IShiftDown`'s site.
 */
type IShiftDown = { found: boolean; back: number };

/*
 * The record of `IShiftFirst`'s site.
 */
type IShiftFirst = { found: boolean; back: number };
