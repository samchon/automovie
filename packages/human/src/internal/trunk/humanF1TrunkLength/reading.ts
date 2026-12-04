import type { AutoMovieVector3Tuple, IAutoMovieHumanF1Placement } from "@automovie/interface";
import { AutoMovieHumanF1Placement } from "../../../generation/AutoMovieHumanF1Placement";
import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import { HIP } from "./HIP";
import { SUPRASTERNALE } from "./SUPRASTERNALE";
import { BITRAGION } from "./BITRAGION";
import { END } from "./END";
import { RUN } from "./RUN";
import type { IReading } from "./IReading";

/*
 * The person's trunk path read from the person's frames.
 */
export function reading(
  frames: IAutoMovieHumanF1Placement.IFrames,
  vertex?: AutoMovieVector3Tuple,
): IReading {
  const floor: AutoMovieVector3Tuple = AutoMovieHumanF1Placement.point(
    "axisFloor",
    frames,
  );
  const crown: AutoMovieVector3Tuple =
    vertex ?? AutoMovieHumanF1Placement.point("axisCrown", frames);
  const tangent: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.unit(
    AutoMovieHumanSegmentFrame.sub(crown, floor),
  );
  function station(p: AutoMovieVector3Tuple): number {
    return AutoMovieHumanSegmentFrame.dot(
      AutoMovieHumanSegmentFrame.sub(p, floor),
      tangent,
    );
  }
  const hip: number = station(
    AutoMovieHumanF1Placement.frame("pelvis", frames).origin,
  );
  const suprasternale: number = station(
    AutoMovieHumanF1Placement.frame("thorax", frames).origin,
  );
  const bitragion: number = station(
    AutoMovieHumanF1Placement.frame("head", frames).origin,
  );
  const end: number = AutoMovieHumanPathRuns.length([floor, crown]);
  return {
    tangent,
    end,
    hip,
    suprasternale,
    shift: hip - HIP,
    trunk: suprasternale - hip - RUN,
    neck: bitragion - suprasternale - (BITRAGION - SUPRASTERNALE),
    head: end - bitragion - (END - BITRAGION),
  };
}
