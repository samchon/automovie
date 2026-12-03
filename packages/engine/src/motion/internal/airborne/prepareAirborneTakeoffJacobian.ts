import type {
  IAutoMovieQuaternion,
  IAutoMovieSolveAirborneTakeoff,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/*
 * The endpoint angle Jacobian of a flight's integrated momentum tangents.
 *
 * For the requested frame's attitude Rx(phi) Rz(theta) Ry(psi), a body rotation
 * tangent v gives phi'=(cos(psi)v.x+sin(psi)v.z)/cos(theta),
 * theta'=-sin(psi)v.x+cos(psi)v.z and psi'=v.y+sin(theta)phi'. The inverse of
 * axes first carries the root-frame tangent into that frame. This is the
 * shooting solver's existing angle differential, factored from its momentum
 * search so it has one numeric owner.
 * Parameter axes: The requested frame's unit orientation in the root frame.
 * Returns: A reader of three rows of angle derivatives per momentum direction,
 * by the unwrapped endpoint angles in radians, in the requested frame, and the
 * body-frame tangents per momentum direction, in input order.
 */
export function prepareAirborneTakeoffJacobian(
  axes: IAutoMovieQuaternion,
): (
  end: IAutoMovieSolveAirborneTakeoff.IAngles,
  variations: readonly IAutoMovieVector3[],
) => number[][] {
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(axes);
  return (
    end: IAutoMovieSolveAirborneTakeoff.IAngles,
    variations: readonly IAutoMovieVector3[],
  ): number[][] => {
    const width: number = variations.length;
    const rows: number[][] = [[], [], []];
    const cosTwist: number = Math.cos(end.twist);
    const sinTwist: number = Math.sin(end.twist);
    const cosTilt: number = Math.cos(end.tilt);
    const sinTilt: number = Math.sin(end.tilt);
    variations.forEach((eta: IAutoMovieVector3, i: number): void => {
      const v: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        back,
        eta,
      );
      const phi: number = (cosTwist * v.x + sinTwist * v.z) / cosTilt;
      rows[0]![i] = phi;
      rows[1]![i] = -sinTwist * v.x + cosTwist * v.z;
      rows[2]![i] = v.y + sinTilt * phi;
    });

    // Indexed writes keep dense inputs packed. Extending afterward also
    // preserves any trailing holes that the original column maps skipped.
    rows[0]!.length = width;
    rows[1]!.length = width;
    rows[2]!.length = width;
    return rows;
  };
}
