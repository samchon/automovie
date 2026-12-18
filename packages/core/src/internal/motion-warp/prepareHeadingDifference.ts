import type {
  IAutoMovieMotionWarp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { shortestDegrees } from "../scalar-arithmetic/scalarArithmetic/shortestDegrees";
import type { ITurn } from "./ITurn";
import { heading } from "./heading";
import { toward } from "./toward";

export function prepareHeadingDifference(
  mode: NonNullable<IAutoMovieMotionWarp.IMask["turn"]>,
  weight: number,
): ITurn {
  if (weight === 0) return (): number => 0;
  return mode === "face"
    ? (
        landing: IAutoMovieRigidTransform,
        target: IAutoMovieRigidTransform,
      ): number => {
        const from: number = heading(landing.rotation);
        const aim: number = toward(landing.position, target.position, from);
        return shortestDegrees(aim - from) * weight;
      }
    : (
        landing: IAutoMovieRigidTransform,
        target: IAutoMovieRigidTransform,
      ): number =>
        shortestDegrees(
          heading(target.rotation) - heading(landing.rotation),
        ) * weight;
}
