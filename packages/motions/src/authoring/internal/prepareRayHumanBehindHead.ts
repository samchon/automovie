import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BEHIND_HEAD_OUTSIDE } from "../../internal/head-placement/HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "../../internal/head-placement/IHumanBehindHeadRay";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

/*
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
    const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      squareHumanFrameVector(
        AutoMovieEngineVector3.scale(across, sign),
        outward,
      ),
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      back,
      outward,
      -radius,
    );
    return (cosine: number, sine: number): IHumanBehindHeadRay => {
      const away: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        AutoMovieEngineVector3.scale(outward, cosine),
        lateral,
        sine,
      );
      return {
        from: AutoMovieEngineVector3.addScaled(
          centre,
          away,
          HUMAN_BEHIND_HEAD_OUTSIDE,
        ),
        direction: AutoMovieEngineVector3.scale(away, -1),
      };
    };
  };
}
