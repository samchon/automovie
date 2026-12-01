import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMoviePoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanBendSearchStrained, prepareHumanBendSearch } from "./AutoMovieMotionHumanBendSearch";
import type { IHumanBendSearchCandidate, IHumanBendSearchScore, searchHumanBendSearch } from "./AutoMovieMotionHumanBendSearch";
import type { IHumanBendChainPrepared } from "./IHumanBendChainPrepared";
import { prepareHumanBendChain } from "./motionHumanBendChain";
import type { IHumanBendPreparationGoal } from "./IHumanBendPreparationGoal";
import type { IHumanBendPreparationPrepared } from "./IHumanBendPreparationPrepared";
import { prepareHumanBendSide } from "./motionHumanBendSide";

/*
 * Prepare one actual unchanged body/trunk/side for all of its requested sweeps.
 */
export function motionHumanBendPreparation(
  fixed: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture" | "side">,
  source?: IHumanBendChainPrepared,
): IHumanBendPreparationPrepared {
  const search: ReturnType<typeof prepareHumanBendSearch> =
    prepareHumanBendSearch(fixed, source);
  return {
    solve: (
      goal: IHumanBendPreparationGoal,
    ): IAutoMovieVector3 => {
      const found: IHumanBendSearchCandidate | string = search(
        goal,
        (): ((
          candidate: IHumanBendSearchCandidate,
        ) => IHumanBendSearchScore) =>
          humanBendSearchStrained,
      );
      if (typeof found !== "string" && found.overshoot === 0)
        return found.elbow;
      if (goal.fallback !== undefined)
        return AutoMovieMotionHumanBend.arm(
          fixed.body,
          fixed.posture,
          fixed.side,
          goal.fallback,
        );
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: fixed.side,
        reason: `AutoMovieMotionHumanBend.solve found no elbow place for the ${fixed.side} hand: ${typeof found === "string" ? found : "every place leaves a joint out of range or the forearm inside the body"}`,
        fix: "move the target to where the arm can bend to it: nearer the shoulder's side and off the body",
      });
    },
    strain: (
      goal: IHumanBendPreparationGoal,
      bend: IAutoMovieVector3,
    ): number => {
      const found: IHumanBendSearchCandidate | string = search(
        goal,
        (
          chain: Parameters<
            Parameters<typeof searchHumanBendSearch>[1]
          >[0],
        ): ((
          candidate: IHumanBendSearchCandidate,
        ) => IHumanBendSearchScore) =>
          prepareHumanBendSide(
            chain.shoulder,
            goal.point,
            bend,
          ),
      );
      return typeof found === "string" || found.overshoot !== 0
        ? Infinity
        : found.strain;
    },
  };
}

/*
 * Actual solve/strain sweeps sharing fixed arm geometry and optional paired
 * trunk preparation.
 */

/*
 * Prepare actual sides of one fixed trunk within one synchronous person
 * operation.
 */
export function humanBendPreparationBoth(
  fixed: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture">,
  resolution?: IAutoMoviePoseResolution.ISource,
): (side: AutoMovieHumanSide) => IHumanBendPreparationPrepared {
  let source: IHumanBendChainPrepared | undefined;
  const sides: Partial<Record<AutoMovieHumanSide, IHumanBendPreparationPrepared>> = {};
  return (side: AutoMovieHumanSide): IHumanBendPreparationPrepared => {
    let current: IHumanBendPreparationPrepared | undefined = sides[side];
    if (current === undefined) {
      source ??= prepareHumanBendChain(
        fixed.body,
        fixed.posture,
        resolution,
      );
      current = motionHumanBendPreparation(
        { ...fixed, side },
        source,
      );
      sides[side] = current;
    }
    return current;
  };
}
