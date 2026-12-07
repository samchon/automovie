import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { humanF1PlacementFrame } from "../../native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";

/**
 * The elbow's centre at a person's upper arm, in the humerus's frame: on the line from the arm path's shoulder turn (`armTurn`, a datum
 * the humerus carries) through f1's elbow, at the upper arm's length from the glenohumeral centre.
 *
 * The arm's skin root, the armscye, is levelled in the arm's caliper frame at station 42 of its path, inside the shoulder turn's
 * window, and the turn's angle is set by the run from `armTurn` to the elbow. `armTurn` stands 22 mm off the line from the
 * glenohumeral centre to the elbow, so an elbow moved along the humerus turned that run by 0.4 degrees at a tenth more length, the frame
 * at station 42 tilted with it, and the armscye's level solve refused the arm on its fold arc under the arm
 * (`docs/techniques/centres-and-paths.md`). Moved along the run, the turn keeps its angle, the root keeps its frame, and the upper
 * arm keeps its length exactly; the humerus turns by the same 0.4 degrees instead, a posture the bind's rest angle absorbs.
 *
 * @param offset f1's elbow offset in the humerus's frame, mm.
 * @param length The person's upper arm, glenohumeral centre to elbow centre, mm.
 * @returns The person's elbow offset.
 */
export function humanF1SegmentLengthsElbow(
  offset: AutoMovieVector3Tuple,
  length: number,
): AutoMovieVector3Tuple {
  const run: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    offset,
    TURN,
  );
  const a: number = AutoMovieEngineSolidVector.dot(run, run);
  const b: number = 2 * AutoMovieEngineSolidVector.dot(TURN, run);
  const c: number = AutoMovieEngineSolidVector.dot(TURN, TURN) - length * length;
  const disc: number = b * b - 4 * a * c;
  if (disc < 0)
    throw new Error(
      "upper arm " + length + " mm cannot reach the shoulder turn's run",
    );
  return AutoMovieEngineSolidVector.add(
    TURN,
    AutoMovieEngineSolidVector.scale(run, (-b + Math.sqrt(disc)) / (2 * a)),
  );
}

/**
 * The arm path's shoulder turn in the humerus's frame on f1.
 */
const TURN: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
  humanF1PlacementFrame("humerus"),
  humanF1PlacementPoint("armTurn"),
);
