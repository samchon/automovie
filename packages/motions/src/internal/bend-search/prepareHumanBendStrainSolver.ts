import type { IAutoMovieVector3 } from "@automovie/interface";
import type {
  IHumanBendSearchCandidate,
} from "./IHumanBendSearchCandidate";
import { humanBendSearchStrained } from "./humanBendSearchStrained";
import {
  prepareSearchHumanBendSearch,
} from "./prepareSearchHumanBendSearch";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendPlaced as IPlaced } from "./IHumanBendPlaced";
import type { IHumanBendGoal as IGoal } from "./IHumanBendGoal";
import type {
  IHumanBendCarried as ICarried,
} from "./IHumanBendCarried";
import type { IHumanBendArmPreset } from "./IHumanBendArmPreset";

/** Bind the arm and placed body before reading candidate wrist goals. */
export function prepareHumanBendStrainSolver(
  { body, side, fallback }: IFixed,
  preparePreset: IHumanBendArmPreset,
): (placed: IPlaced, shared: boolean) => (goal: IGoal) => IAutoMovieVector3 {
  const preset: ((posture: ICarried) => IAutoMovieVector3) | undefined =
    fallback === undefined
      ? undefined
      : preparePreset(body, side, fallback);
  const search: ReturnType<typeof prepareSearchHumanBendSearch> =
    prepareSearchHumanBendSearch(body, side);
  const rank = (): typeof humanBendSearchStrained => humanBendSearchStrained;
  return (placed: IPlaced, shared: boolean) => {
    const sweep: ReturnType<typeof search> = search(placed, shared);
    const hint: IAutoMovieVector3 | undefined = shared
      ? preset?.(placed.posture)
      : undefined;
    return (goal: IGoal): IAutoMovieVector3 => {
      const found: IHumanBendSearchCandidate | string = sweep(goal, rank);
      if (typeof found !== "string" && found.overshoot === 0) return found.elbow;
      if (hint !== undefined) return { ...hint };
      if (preset !== undefined) return preset(placed.posture);
      throw new AutoMovieMotionHumanRefusal({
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
