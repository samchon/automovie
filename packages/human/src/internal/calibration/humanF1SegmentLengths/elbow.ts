import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

export function elbow(
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const run: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.sub(
    offset,
    TURN,
  );
  const a: number = AutoMovieHumanSegmentFrame.dot(run, run);
  const b: number = 2 * AutoMovieHumanSegmentFrame.dot(TURN, run);
  const c: number = AutoMovieHumanSegmentFrame.dot(TURN, TURN) - length * length;
  const disc: number = b * b - 4 * a * c;
  if (disc < 0)
    throw new Error(
      "upper arm " + length + " mm cannot reach the shoulder turn's run",
    );
  return AutoMovieHumanSegmentFrame.add(
    TURN,
    AutoMovieHumanSegmentFrame.scale(run, (-b + Math.sqrt(disc)) / (2 * a)),
  );
}

/*
 * The arm path's shoulder turn in the humerus's frame on f1.
 */
const TURN: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toLocal(
  AutoMovieHumanF1Placement.frame("humerus"),
  AutoMovieHumanF1Placement.point("armTurn"),
);
