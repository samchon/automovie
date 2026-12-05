import { IAutoMovieClip } from "@automovie/interface";

import { AutoMovieEngineCoupling } from "../../film/AutoMovieEngineCoupling";
import type { ICoupleContext } from "./ICoupleContext";

/**
 * Add genuine immutable prerequisites only when the admitted owner explicitly
 * lends their producer.
 */
export function compilePreparedAttach(
  context: ICoupleContext,
  input: Parameters<typeof AutoMovieEngineCoupling.compileAttach>[0],
): IAutoMovieClip {
  if (context.prepareRig !== undefined)
    input.poseResolution = context.prepareRig(
      input.parentSkeleton,
      input.jointAxes,
      input.restFrames,
    );
  return AutoMovieEngineCoupling.compileAttach(input);
}
