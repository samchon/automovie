import { AutoMovieCompilerPresentation } from "@automovie/compiler";
import type {
  IAutoMovieMotionTakeAnchor,
  IAutoMovieProductionReader,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IMotionTakeSubjects } from "./IMotionTakeSubjects";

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
  const matched: { readonly entryId: string } | undefined =
    production.layout.entries[anchor.entry];
  const entryId: string = matched?.entryId ?? replay.entryId;
  const outputSeconds: number =
    matched === undefined ? replay.anchor.outputSeconds : anchor.outputSeconds;
  const camera: ReturnType<IAutoMovieProductionReader["layerCamera"]> =
    production.layerCamera(entryId, outputSeconds);
  return {
    bodies: AutoMovieCompilerPresentation.bodies(staged),
    camera: camera.success ? camera.value : { errors: camera.errors },
  };
}
