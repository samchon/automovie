import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { squareHumanFrameVector } from "../reference-frames/squareHumanFrameVector";
import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "./IHumanBehindHeadRay";

/**
 * The ray that finds a palm's place behind the head: from outside the head
 * toward its centre, turned from straight behind toward the side about the
 * head's vertical.
 * Parameter radius: The head's radius, metres.
 * Parameter side: The hand's side.
 * Returns: The reader of the head's place (the `headBack` region's point and
 * outward normal, world metres, and the head link's +X, the body's left). It
 * returns the reader of the turn from straight behind, by its cosine and sine:
 * where the ray starts and its direction.
 */
export function prepareRayHumanBehindHead(
  radius: number,
  side: AutoMovieHumanSide,
): (
  back: IAutoMovieVector3,
  outward: IAutoMovieVector3,
  across: IAutoMovieVector3,
) => (cosine: number, sine: number) => IHumanBehindHeadRay {
  const sign: number = side === "left" ? 1 : -1;
  return (
    back: IAutoMovieVector3,
    outward: IAutoMovieVector3,
    across: IAutoMovieVector3,
  ): ((cosine: number, sine: number) => IHumanBehindHeadRay) => {
    const lateral: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      squareHumanFrameVector(
        AutoMovieCoreVector3.scale(across, sign),
        outward,
      ),
    );
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      back,
      outward,
      -radius,
    );
    return (cosine: number, sine: number): IHumanBehindHeadRay => {
      const away: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        AutoMovieCoreVector3.scale(outward, cosine),
        lateral,
        sine,
      );
      return {
        from: AutoMovieCoreVector3.addScaled(
          centre,
          away,
          HUMAN_BEHIND_HEAD_OUTSIDE,
        ),
        direction: AutoMovieCoreVector3.scale(away, -1),
      };
    };
  };
}
