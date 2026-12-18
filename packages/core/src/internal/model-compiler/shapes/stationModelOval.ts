import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { stationModelBar } from "../stationModelBar";
import type { IModelOvalSize } from "./IModelOvalSize";

/**
 * The frame at a share of an oval bar's length, on its axis or at an angle on
 * its surface: `+X` along the bar and `+Y` out of it.
 *
 * The point and the normal, which is square to the tangent, are those of the
 * ellipse in `ElCLib::EllipseD1` of OCCT `e9852726ce`
 * (`TKMath/ElCLib/ElCLib.cxx`).
 *
 * @param run The bar's length between its anchors, metres.
 * @throws {Error} If the station lies off the bar or its angle is not finite.
 */
export function stationModelOval(
  { across, along }: IModelOvalSize,
  run: number,
  { at, angle }: IAutoMovieModelAnchor.IShare,
): IAutoMovieRigidTransform {
  const axis: IAutoMovieRigidTransform = stationModelBar(run, { at });
  if (angle === undefined) return axis;
  if (!Number.isFinite(angle))
    throw new Error(`a station's angle of ${angle} is not finite`);
  const cosine: number = Math.cos(angle * DEG2RAD);
  const sine: number = Math.sin(angle * DEG2RAD);
  const size: number = Math.hypot(along * cosine, across * sine);
  const x: number = (along * cosine) / size;
  const z: number = (across * sine) / size;
  return {
    position: { x: across * cosine, y: axis.position.y, z: along * sine },
    rotation: quaternionFromBasis(
      { x: 0, y: 1, z: 0 },
      { x, y: 0, z },
      { x: z, y: 0, z: -x },
    ),
  };
}
