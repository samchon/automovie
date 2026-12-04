import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { FLOOR } from "./FLOOR";
import { TANGENT } from "./TANGENT";
import type { IReading } from "./IReading";
import { reading } from "./reading";

/**
 * How far the map leaves a point of f1's thorax behind the thorax's own move,
 * in the person's thorax frame, mm: its station's move less the thorax's, the
 * hip centres' shift and the trunk's change, along the person's path. The
 * neck's change does not move the thorax, though its ramp's window reaches a
 * little below suprasternale.
 */
export function lag(
  frames: IAutoMovieHumanF1Placement.IFrames,
  m: AutoMovieHumanPathRuns.IMap,
  point: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const read: IReading = reading(frames);
  const s: number = AutoMovieHumanSegmentFrame.dot(
    AutoMovieHumanSegmentFrame.sub(point, FLOOR),
    TANGENT,
  );
  const short: number = m(s) - s - (read.shift + read.trunk);
  return AutoMovieHumanSegmentFrame.toLocalDirection(
    AutoMovieHumanF1Placement.frame("thorax", frames),
    AutoMovieHumanSegmentFrame.scale(read.tangent, short),
  );
}
