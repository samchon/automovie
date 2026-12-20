import { type IAutoMovieGeometryError, type IAutoMoviePhysicalHullFaces, type IAutoMovieResult, type IAutoMovieVector3 } from "@automovie/interface";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { type IPoint } from "./IPoint";
import { type IPlane } from "./IPlane";
import { side } from "./side";
import { dot } from "./dot";
import { cross } from "./cross";
import { subtract } from "./subtract";

export function supportPlane(
  face: IAutoMoviePhysicalHullFaces.IFace,
  authored: ReadonlyMap<IAutoMovieVector3, IPoint>,
): IAutoMovieResult<IPlane, IAutoMovieGeometryError, null> {
  const origin: IPoint = authored.get(face.loop[0]!)!;
  const axis: IPoint = subtract(authored.get(face.loop[1]!)!, origin);
  for (let i: number = 2; i < face.loop.length; i++) {
    const normal: IPoint = cross(
      axis,
      subtract(authored.get(face.loop[i]!)!, origin),
    );
    if (dot(normal, normal).numerator === 0n) continue;
    const plane: IPlane = { normal, offset: dot(normal, origin) };
    if (
      face.loop.some(
        (point: IAutoMovieVector3): boolean =>
          side(plane, authored.get(point)!) !== 0,
      )
    )
      return refuseGeometry("mesh", "Convex fracture requires planar supporting faces.", {
        path: "$input.corners",
        value: face.loop,
      });
    return { success: true, value: plane };
  }
  return refuseGeometry(
    "mesh",
    "Convex fracture requires supporting faces of positive area.",
    { path: "$input.corners", value: face.loop },
  );
}
