import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { EYE_DOWN as HAND_TO_FACE_SHEET_EYE_DOWN } from "./EYE_DOWN";
import { HEAD as HAND_TO_FACE_SHEET_HEAD } from "./HEAD";
import type { HeadContext } from "./HeadContext";
import type { ISight } from "./ISight";
import { prepareLay } from "./prepareLay";
import { prepareSight } from "./prepareSight";

/*
 * Where a hand-to-face task holds a sheet to be read: the one task whose place
 * is not a region of the face but a point before the eyes, split from
 * `handToFace` so each file holds one responsibility.
 */

/**
 * The head's flexion for reading a held sheet, degrees: the measured reading
 * flexion (`HEAD`), and more only where the line of sight to the sheet (`of`)
 * falls further below the head than the eye can turn (`EYE_DOWN`), the rest
 * of it then carried by the head.
 *
 * @param context The body.
 * @param side The reading hand.
 * @returns For the entry posture, whose eyes and shoulder place the sheet,
 * degrees of flexion, positive down.
 */
export function prepareHead(
  context: Pick<IAutoMovieMotionHumanActionContext, HeadContext>,
  side: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const sight: ReturnType<typeof prepareSight> = prepareSight(context, side);
  const lay: ReturnType<typeof prepareLay> = prepareLay(context, side);
  return (posture: IAutoMovieMotionHumanPosture): number => {
    const seen: ISight = sight(posture);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      lay(posture, seen).point,
      seen.eyes,
    );
    const down: number =
      (Math.atan2(-line.y, Math.hypot(line.x, line.z)) * 180) / Math.PI;
    return Math.max(
      HAND_TO_FACE_SHEET_HEAD,
      down - HAND_TO_FACE_SHEET_EYE_DOWN,
    );
  };
}
