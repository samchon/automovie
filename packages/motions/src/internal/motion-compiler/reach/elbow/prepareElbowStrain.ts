import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBend,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendSearchCandidate } from "../../../bend-search/IHumanBendSearchCandidate";
import { humanBendSearchStrained } from "../../../bend-search/humanBendSearchStrained";
import { prepareSearchHumanBendSearch } from "../../../bend-search/prepareSearchHumanBendSearch";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareElbowPreset } from "./prepareElbowPreset";

/**
 * Place an elbow where a hand's goal strains the arm least.
 *
 * Preparing a posture once serves several wrists. `shared` says that more than
 * one wrist follows, so the search keeps the placed body for them.
 *
 * @param props The performer, the arm and the named pose that stands in where
 *   no elbow place is allowed.
 * @returns The stage of a posture, then the reader of a wrist: the elbow, world
 *   metres, or a `reach` finding on `elbow` without an allowed place or a
 *   stand-in.
 */
export function prepareElbowStrain(
  props: Required<Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">>,
): (
  placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
  shared?: boolean,
) => (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
) => IAutoMovieResult.ISuccess<IAutoMovieVector3, IAutoMovieMotionError>;
export function prepareElbowStrain(
  props: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">,
): (
  placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
  shared?: boolean,
) => (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>;
export function prepareElbowStrain({
  body,
  side,
  fallback,
}: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side" | "fallback">): (
  placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
  shared?: boolean,
) => (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(body, side);
  const preset: ReturnType<typeof prepareElbowPreset> | undefined =
    fallback === undefined
      ? undefined
      : prepareElbowPreset(body, side, fallback);
  return (
    placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
    shared: boolean = false,
  ) => {
    const sweep: ReturnType<typeof search> = search(placed, shared);
    return (
      goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
    ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> => {
      const found: IHumanBendSearchCandidate | string = sweep(
        goal,
        (): typeof humanBendSearchStrained => humanBendSearchStrained,
      );
      if (typeof found !== "string" && found.overshoot === 0)
        return { success: true, value: found.elbow };
      if (preset !== undefined)
        return { success: true, value: preset(placed.posture) };
      return refuseHumanMotion({
        kind: "reach",
        axis: "elbow",
        value: side,
        reason: `no elbow place reaches the ${side} hand: ${
          typeof found === "string"
            ? found
            : "every place leaves a joint out of range or the forearm inside the body"
        }`,
        fix: "move the target to where the arm can bend to it: nearer the shoulder's side and off the body",
      });
    };
  };
}
