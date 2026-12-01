import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { HUMAN_BEHIND_HEAD_OUTSIDE } from "./HUMAN_BEHIND_HEAD_OUTSIDE";
import type { IHumanBehindHeadRay } from "./IHumanBehindHeadRay";
import { squareHumanFrameVector } from "./squareHumanFrameVector";

/*
 * The ray that finds a palm's place behind the head: from outside the head
 * toward its centre, turned from straight behind toward the side about the
 * head's vertical.
 * Parameter back: The `headBack` region's point, world metres.
 * Parameter outward: The region's outward normal.
 * Parameter across: The head link's +X, the body's left.
 * Parameter radius: The head's radius, metres.
 * Parameter side: The hand's side.
 * Parameter turn: The turn from straight behind, radians.
 * Returns: Where the ray starts and its direction.
 */
export function rayHumanBehindHead(
  back: IAutoMovieVector3,
  outward: IAutoMovieVector3,
  across: IAutoMovieVector3,
  radius: number,
  side: AutoMovieHumanSide,
  turn: number,
): IHumanBehindHeadRay {
  const lateral: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    squareHumanFrameVector(
      AutoMovieEngineVector3.scale(across, side === "left" ? 1 : -1),
      outward,
    ),
  );
  const away: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.scale(outward, Math.cos(turn)),
    lateral,
    Math.sin(turn),
  );
  return {
    from: AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(back, outward, -radius),
      away,
      HUMAN_BEHIND_HEAD_OUTSIDE,
    ),
    direction: AutoMovieEngineVector3.scale(away, -1),
  };
}
