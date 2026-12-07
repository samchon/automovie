import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { halfEquineBar } from "./halfEquineBar";

/**
 * A placed bar's start: its centre less its half length along local +Y.
 * @param part A part with a transform.
 * @returns The start, in the part's parent space.
 */
export function startEquineBar(part: IAutoMovieModelPart): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    part.transform!.translation,
    halfEquineBar(part),
  );
}
