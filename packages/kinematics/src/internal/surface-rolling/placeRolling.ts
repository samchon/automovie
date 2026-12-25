import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieKinematicsSurfaceRolling } from "../../services/AutoMovieKinematicsSurfaceRolling";
import type { IPlaceState } from "../least-work/IPlaceState";
import type { IRollingPair } from "./IRollingPair";
import { placeRound } from "./placeRound";
import { seePair } from "./seePair";

/**
 * Place the frame that a relation names on its round side, seen from the other side, or `null` where nothing gives it.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2](https://www.cds.caltech.edu/~murray/mlswiki/): relative `SE(3)` rigid-body frame composition between supporting and rolling links.
 */
export function placeRolling({
  staging,
  pieces,
  statement,
  second,
  side,
}: AutoMovieKinematicsSurfaceRolling.IPlace): IAutoMovieRigidTransform | null {
  const { frames } = staging.statements[statement]!;
  const pair: IRollingPair | string | null = seePair(
    staging,
    frames[0]!,
    frames[1]!,
  );
  if (pair === null || typeof pair === "string") return null;
  const seen: IPlaceState | string = placeRound(
    staging,
    pieces,
    pair,
    second,
    side,
  );
  if (typeof seen === "string") return null;
  const { position, rotation } = seen.at;
  return {
    position: AutoMovieGeometryVector3.subtract(
      position,
      AutoMovieGeometryQuaternion.rotateVector(rotation, pair.pivot),
    ),
    rotation,
  };
}
