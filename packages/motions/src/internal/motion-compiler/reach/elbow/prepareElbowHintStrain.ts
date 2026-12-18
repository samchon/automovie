import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendChain } from "../../../bend-search/IHumanBendChain";
import type { IHumanBendSearchCandidate } from "../../../bend-search/IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "../../../bend-search/IHumanBendSearchScore";
import { prepareSearchHumanBendSearch } from "../../../bend-search/prepareSearchHumanBendSearch";
import { prepareHumanBendSide } from "../../../bend-strain/prepareHumanBendSide";

/**
 * Read how far an arm strains with its elbow toward a given point, by the
 * measure `prepareElbowStrain` minimises.
 *
 * @param props The performer and the arm.
 * @returns The reader of a posture, a wrist and the point the elbow bends
 *   toward: the strain, unitless, or `Infinity` when the wrist is out of reach
 *   or that elbow place is not allowed.
 */
export function prepareElbowHintStrain({
  body,
  side,
}: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "side">): (
  moment: Pick<
    IAutoMovieMotionHumanBend.ISolve,
    "posture" | "trunk" | "point" | "rotation"
  >,
  bend: IAutoMovieVector3,
) => number {
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(body, side);
  return (
    moment: Pick<
      IAutoMovieMotionHumanBend.ISolve,
      "posture" | "trunk" | "point" | "rotation"
    >,
    bend: IAutoMovieVector3,
  ): number => {
    const found: IHumanBendSearchCandidate | string = search(moment)(
      moment,
      ({
        shoulder,
      }: IHumanBendChain): ((
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore) =>
        prepareHumanBendSide(shoulder, moment.point, bend),
    );
    return typeof found === "string" || found.overshoot !== 0
      ? Infinity
      : found.strain;
  };
}
