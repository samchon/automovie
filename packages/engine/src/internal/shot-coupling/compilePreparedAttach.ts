import { IAutoMovieClip } from "@automovie/interface";

import type { AutoMovieEngineFilmTypes } from "../../film/AutoMovieEngineFilmTypes";
import type { ICoupleContext } from "./ICoupleContext";
import { compileAttach } from "./compileAttach";

/**
 * Add genuine immutable prerequisites only when the admitted owner explicitly
 * lends their producer.
 */
export function compilePreparedAttach(
  context: ICoupleContext,
  input: AutoMovieEngineFilmTypes.ICompileAttachProps,
): IAutoMovieClip {
  if (context.prepareRig !== undefined)
    input.poseResolution = context.prepareRig(
      input.parentSkeleton,
      input.jointAxes,
      input.restFrames,
    );
  return compileAttach(input, context.preparePose);
}
