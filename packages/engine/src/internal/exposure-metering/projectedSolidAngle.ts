import type { IAutoMovieAreaLight, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import { clipAbove } from "./clipAbove";
import { FORWARD } from "./FORWARD";

/*
 * The projected solid angle of an area panel seen from the point, clipped to
 * the half-space above the measured plane: the factor that multiplies the
 * panel's luminance to give illuminance (Lambert's polygon formula, after Arvo
 * 1995). Zero behind the panel's emitting face.
 */
export function projectedSolidAngle(
  light: IAutoMovieAreaLight,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): number {
  const rotation: IAutoMovieQuaternion = light.transform.rotation;
  const centre: IAutoMovieVector3 = light.transform.translation;
  const front: IAutoMovieVector3 = rotateVector(
    rotation,
    FORWARD,
  );
  if (
    dot(
      subtract(point, centre),
      front,
    ) <= 0
  )
    return 0;

  const across: IAutoMovieVector3 = scale(
    rotateVector(rotation, { x: 1, y: 0, z: 0 }),
    light.width / 2,
  );
  const up: IAutoMovieVector3 = scale(
    rotateVector(rotation, { x: 0, y: 1, z: 0 }),
    light.height / 2,
  );

  // Corners relative to the point, in order around the panel.
  const corners: IAutoMovieVector3[] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(
    ([u, v]: number[]): IAutoMovieVector3 =>
      subtract(
        add(
          centre,
          add(
            scale(across, u!),
            scale(up, v!),
          ),
        ),
        point,
      ),
  );
  const clipped: IAutoMovieVector3[] = clipAbove(corners, normal);

  // Lambert's formula: each edge subtends angle Θ about the unit normal Γ of
  // the plane through the point and the edge; the sum is signed by winding, so
  // its magnitude is taken.
  let sum: number = 0;
  for (let i: number = 0; i < clipped.length; ++i) {
    const a: IAutoMovieVector3 = clipped[i]!;
    const b: IAutoMovieVector3 = clipped[(i + 1) % clipped.length]!;
    const edgeNormal: IAutoMovieVector3 = cross(a, b);
    const sine: number = length(edgeNormal);
    if (sine === 0) continue;
    const angle: number = Math.atan2(sine, dot(a, b));
    sum += (angle * dot(edgeNormal, normal)) / sine;
  }
  return Math.abs(sum) / 2;
}
