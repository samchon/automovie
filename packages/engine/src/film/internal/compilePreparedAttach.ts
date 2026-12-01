import { IAutoMovieClip } from "@automovie/interface";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";
import type { ICoupleContext } from "./ICoupleContext";

/*
 * Add genuine immutable prerequisites only when the admitted owner explicitly
 * lends their producer.
 */
export function compilePreparedAttach(
  context: ICoupleContext,
  input: Parameters<typeof AutoMovieEngineFilm.compileAttach>[0],
): IAutoMovieClip {
  if (context.prepareRig !== undefined)
    input.poseResolution = context.prepareRig(
      input.parentSkeleton,
      input.jointAxes,
      input.restFrames,
    );
  return AutoMovieEngineFilm.compileAttach(input);
}
