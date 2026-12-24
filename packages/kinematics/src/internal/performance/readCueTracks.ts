import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionPerformance as Performance,
} from "@automovie/interface";

import { prepareCueTracks } from "./prepareCueTracks";

/** Read opening placements only for tracks passing over a named performer. */
export function readCueTracks(
  root: Context.IMember<Performance> | undefined,
): ReturnType<typeof prepareCueTracks> {
  return prepareCueTracks(root?.field("cues")?.value, (id) => {
    const source = root?.child("performers")?.named(id)?.child("source")?.value;
    return source?.type === "spawn" ? source.frame.position : undefined;
  });
}
