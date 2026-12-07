import type {
  IAutoMovieMotionWarp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ITurn } from "./ITurn";
import { heading } from "./heading";
import { toward } from "./toward";
import { wrap } from "./wrap";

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
        return wrap(aim - from) * weight;
      }
    : (
        landing: IAutoMovieRigidTransform,
        target: IAutoMovieRigidTransform,
      ): number =>
        wrap(heading(target.rotation) - heading(landing.rotation)) * weight;
}
