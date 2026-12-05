import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "./humanFootHeading";
import { humanFootPitchAt } from "./humanFootPitchAt";

/**
 * A foot's pitch from its rotation, about the lateral axis `heading` reads,
 * so it runs past ±90° where the foot points past vertical.
 * Parameter rotation: The foot's world rotation, a heading and a pitch.
 * Returns: Degrees, positive toes up.
 */
export function humanFootPitch(rotation: IAutoMovieQuaternion): number {
  const toes: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  return humanFootPitchAt(toes, humanFootHeading(rotation));
}
