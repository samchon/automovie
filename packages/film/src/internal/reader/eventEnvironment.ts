import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import type { IShotReader } from "./IShotReader";
import { movedPlacements } from "./movedPlacements";

/** Resolve a placement once per event, after joint motion, releases and carrier motion. */
export function eventEnvironment(
  scene: IStagedScene,
  sample: IAutoMovieStagedSample,
  poseAt: NonNullable<IShotReader["posedStageAt"]>,
  ridingAt: IShotReader["ridingAt"],
  observe: (answer: ReturnType<IAutoMovieCompilerEnvironment["pose"]>) => void,
): IShotReader["stage"] {
  const { second, side } = sample;
  const posed = poseAt(second, side, sample);
  if (posed.pose) observe(posed.pose);
  const riding = ridingAt?.(second, side);
  if (!riding?.ridingCount) return posed.stage;
  const moved = riding.poseAt(movedPlacements(scene, sample), posed.stage);
  if (moved.publication) observe(moved.publication);
  return moved.stage;
}
