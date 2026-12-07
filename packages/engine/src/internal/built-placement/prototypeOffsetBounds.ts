import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieQuaternion,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import { identity } from "../rotation/quaternion/identity";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { prepareFromEuler } from "../rotation/quaternion/prepareFromEuler";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { UP } from "../vectors/vector3/UP";
import { boxCorners } from "../vectors/vector3/boxCorners";
import { boundWorldPoints } from "../world-point-bounds/boundWorldPoints";
import { scaled } from "./scaled";

/*
 * The prototype offset shared by every compact, non-explicit layout slot.
 */
export function prototypeOffsetBounds(
  set: IAutoMovieInstanceSetDesign,
  corners: readonly IAutoMovieVector3[],
): IAutoMovieSubjectBox {
  const scaleRange: IAutoMovieInstanceSetDesign["variation"]["scale3"] =
    set.variation.scale3;
  const scales: IAutoMovieVector3[] =
    scaleRange === undefined
      ? [set.variation.scale.min, set.variation.scale.max].map(
          (scale: number): IAutoMovieVector3 => ({
            x: scale,
            y: scale,
            z: scale,
          }),
        )
      : boxCorners(scaleRange.min, scaleRange.max);
  const rotationRange: IAutoMovieInstanceSetDesign["variation"]["rotationDeg"] =
    set.variation.rotationDeg;
  const rotationVaries: boolean =
    rotationRange !== undefined &&
    (rotationRange.x.min !== rotationRange.x.max ||
      rotationRange.y.min !== rotationRange.y.max ||
      rotationRange.z.min !== rotationRange.z.max);
  if (rotationVaries) {
    let radius: number = 0;
    for (const corner of corners)
      for (const scale of scales) {
        const reach: IAutoMovieVector3 = scaled(corner, scale);
        radius = Math.max(radius, Math.hypot(reach.x, reach.y, reach.z));
      }
    return {
      min: { x: -radius, y: -radius, z: -radius },
      max: { x: radius, y: radius, z: radius },
    };
  }
  const variationRotation: IAutoMovieQuaternion =
    rotationRange === undefined
      ? identity()
      : prepareFromEuler()({
          x: rotationRange.x.min,
          y: rotationRange.y.min,
          z: rotationRange.z.min,
          order: "XYZ",
        });
  const rotation: IAutoMovieQuaternion = normalize(
    multiply(
      prepareAxisAngle(UP)(set.facingDeg),
      variationRotation,
    ),
  );
  return boundWorldPoints(
    corners.flatMap((corner: IAutoMovieVector3): IAutoMovieVector3[] =>
      scales.map((scale: IAutoMovieVector3): IAutoMovieVector3 =>
        rotateVector(rotation, scaled(corner, scale)),
      ),
    ),
  )!;
}
