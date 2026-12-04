import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { TANGENT } from "./TANGENT";

export function offset(
  segment: "thorax" | "head",
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocalDirection(
    AutoMovieHumanF1Placement.frame(
      segment === "thorax" ? "pelvis" : "thorax",
    ),
    TANGENT,
  );
  const along: number = AutoMovieHumanSegmentFrame.dot(offset, tangent);
  const square: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
    offset,
    AutoMovieHumanSegmentFrame.scale(tangent, along),
  );
  const across: number = AutoMovieHumanSegmentFrame.dot(square, square);
  if (length * length <= across)
    throw new Error(
      segment +
        " length " +
        length +
        " mm is shorter than its offset square to the trunk path",
    );
  const next: number = Math.sqrt(length * length - across);
  return next === along
    ? offset
    : AutoMovieHumanSegmentFrame.add(
        square,
        AutoMovieHumanSegmentFrame.scale(tangent, next),
      );
}
