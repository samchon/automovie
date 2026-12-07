import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "./IHumanFootHeadingPitch";
import { humanFootHeading } from "./humanFootHeading";
import { humanFootPitchAt } from "./humanFootPitchAt";

/**
 * Read heading and toes-up pitch from the same foot rotation, sharing the
 * lateral-axis heading needed by both values.
 * Parameter rotation: The foot's world rotation.
 * Returns: A fresh degree-valued pair, preserving pitch beyond vertical.
 */
export function humanFootHeadingPitch(
  rotation: IAutoMovieQuaternion,
): IHumanFootHeadingPitch {
  const angle: number = humanFootHeading(rotation);
  const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return { heading: angle, pitch: humanFootPitchAt(toes, angle) };
}
