import type {
  IAutoMovieMotionTakeAnchor,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IMotionTakeSubjects } from "./IMotionTakeSubjects";
import { describeStagedBodies } from "./describeStagedBodies";

/**
 * State where everything in a take stands at its saved second.
 *
 * A camera whose placement the production refuses is listed with the findings. The
 * bodies of a staging are all listed, whether they act or are handled.
 */
export function describeMotionTakeSubjects(
  anchor: IAutoMovieMotionTakeAnchor,
  replay: AutoMovieHostMotionTake.IReplay,
): IMotionTakeSubjects {
  const { production, staged }: AutoMovieHostMotionTake.IReplay = replay;
  const camera: ReturnType<IAutoMovieProductionReader["layerCamera"]> =
    production.layerCamera(
      production.layout.entries[anchor.entry]!.entryId,
      anchor.outputSeconds,
    );
  return {
    bodies: describeStagedBodies(staged),
    camera: camera.success ? camera.value : { errors: camera.errors },
  };
}
