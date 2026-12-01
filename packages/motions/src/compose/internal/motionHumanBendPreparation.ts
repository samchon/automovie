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
 * Select the original default elbow ranking for a current moving hand.
 *
 * The search is a pure function of the body and of the request's fields it
 * reads (the trunk's root, heading, pitch, roll and joints, the arm, the
 * wrist, the hand's rotation and the fallback), and a performance asks the
 * same request again and again (a hand target assembled once per consumer
 * of the same instant), so each body keeps the places it has found by
 * those fields, read exactly, and answers a repeat with a copy of the
 * place found before: the place `AutoMovieMotionHumanBend.solve` returns.
 * A refusal is not kept, so a repeat refuses afresh.
 */
export function humanBendPreparationDefaultBend(
  goal: IAutoMovieMotionHumanBend.ISolve,
): IAutoMovieVector3 {
  let found: Map<string, IAutoMovieVector3> | undefined = FOUND.get(
    goal.body,
  );
  if (found === undefined) FOUND.set(goal.body, (found = new Map()));
  const key: string = JSON.stringify([
    goal.side,
    goal.point,
    goal.rotation ?? null,
    goal.fallback ?? null,
    goal.posture.root,
    goal.posture.yaw,
    goal.posture.pitch ?? 0,
    goal.posture.roll ?? 0,
    goal.posture.joints ?? null,
  ]);
  const kept: IAutoMovieVector3 | undefined = found.get(key);
  if (kept !== undefined) return { ...kept };
  const place: IAutoMovieVector3 = AutoMovieMotionHumanBend.solve(goal);
  if (found.size >= FOUND_LIMIT) found.clear();
  found.set(key, { ...place });
  return place;
}

/*
 * The places `defaultBend` has found, by body.
 */
const FOUND: WeakMap<
  IAutoMovieMotionHumanBend.ISolve["body"],
  Map<string, IAutoMovieVector3>
> = new WeakMap();

/*
 * The most places `defaultBend` keeps for one body; past it the kept places
 * are dropped and found again as asked.
 */
const FOUND_LIMIT: number = 4096;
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
