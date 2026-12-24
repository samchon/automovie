import type { IAutoMovieResolvedFrame, IAutoMovieResolvedStaging } from "@automovie/interface";

import { bodiesOfFrame } from "./bodiesOfFrame";

/**
 * Numbers of the bodies on which the place of a frame can hang.
 *
 * A common mass counts whatever its bodies bear at a second, so it can hang on every body.
 */
export function bodiesRead({ bodies }: IAutoMovieResolvedStaging, frame: IAutoMovieResolvedFrame): readonly number[] {
  return hasMass(frame) ? [...bodies.keys()] : bodiesOfFrame(frame);
}

function hasMass(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" && (frame.rule.type === "mass" || frame.of.some(hasMass));
}
