import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";

/**
 * Recover a joint's turning axis before subsequent turns in its frame.
 * The final child rotation contains the whole ordered product of turns.
 * A subsequent slide can move the pivot away from the child, so that
 * child's position cannot prove that a reflected sample is safe.
 */
export function restTurnAxis(
  poser: IHumanSkinPoser["poser"],
  of: string,
  axes: readonly IAutoMovieRigAxis[],
  turn: IAutoMovieRigAxis,
  rotation: IAutoMovieQuaternion,
): { direction: IAutoMovieVector3; atChild: boolean } {
  let direction: IAutoMovieVector3 = turn.direction;
  let atChild: boolean = turn.motion === "turn";
  for (let i = axes.indexOf(turn) + 1; i < axes.length; ++i) {
    const later = axes[i]!;
    const value: number = poser.valueOf({ of, axis: later.id })!(poser.rest);
    if (value === 0) continue;
    if (later.motion === "slide") atChild = false;
    else direction = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.prepareAxisAngle(later.direction)(-value), direction);
  }
  return { direction: AutoMovieGeometryQuaternion.rotateVector(rotation, direction), atChild };
}
