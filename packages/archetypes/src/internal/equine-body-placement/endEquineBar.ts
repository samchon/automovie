import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { halfEquineBar } from "./halfEquineBar";

/**
 * A placed bar's end: its centre plus its half length along local +Y.
 * @param part A part with a transform.
 * @returns The end, in the part's parent space.
 */
export function endEquineBar(part: IAutoMovieModelPart): IAutoMovieVector3 {
  return AutoMovieCoreVector3.add(
    part.transform!.translation,
    halfEquineBar(part),
  );
}
