import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { wayToLink } from "./wayToLink";
import { wholeBody } from "./wholeBody";

/**
 * Name the roots and coordinates on which a frame rests at the moment at which it is read.
 *
 * A frame that is held or that the base places rests on those of the frame from which it is
 * made. A body that a rule names as a whole, for its mass or its surface, counts as a whole.
 */
export function frameUnknowns(
  staging: IAutoMovieResolvedStaging,
  frame: IAutoMovieResolvedFrame,
): readonly IAutoMovieResolvedPart.IUnknown[] {
  if (frame.type === "fixed")
    return frame.body < 0 ? [] : [wayToLink(staging, frame.body, frame.link)];
  if (frame.type === "loose") return [wholeBody(staging, frame.body)];
  return [
    ...Array.from(frame.bodies, (
      body: number,
    ): IAutoMovieResolvedPart.IUnknown => wholeBody(staging, body)),
    ...frame.of.flatMap((one: IAutoMovieResolvedFrame) => frameUnknowns(staging, one)),
  ];
}
