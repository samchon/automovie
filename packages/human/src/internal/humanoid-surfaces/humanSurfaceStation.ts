import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanoidSurfaceRegion } from "../humanoid-rom/IHumanoidSurfaceRegion";

/**
 * Place the same station on the rig and polygon. A population height applies
 * only inside the segment it describes. Outside that range the local drawing
 * supplies its own landmark between the same two joints.
 */
export function humanSurfaceStation(
  station: IHumanoidSurfaceRegion.IOrigin,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  level?: number,
  depth?: { readonly rear: number; readonly front: number },
): IAutoMovieVector3 {
  if (station.type === "level") {
    if (level !== undefined && to.y > from.y) {
      const share: number = (level - from.y) / (to.y - from.y);
      if (share >= 0 && share <= 1) return AutoMovieGeometryVector3.prepareLerp(from, to)(share);
      if ((share < 0 || share > 1) && station.localShare !== undefined)
        return AutoMovieGeometryVector3.prepareLerp(from, to)(station.localShare);
    }
    throw new Error(
      `The landmark is outside the span from ${station.bone} to ${station.toward}.`,
    );
  }
  const point: IAutoMovieVector3 = AutoMovieGeometryVector3.prepareLerp(from, to)(station.share);
  if (depth && station.frontTangent) {
    // The chest closes on the neck's lower ring. On a short trunk or
    // under a large head the cervical pivot can lie behind that ring.
    // Keep the height and aim of the yoke, starting under the rear rim
    // if the joint line would put the origin behind the entire shoulder.
    if (station.frontTangent === "end")
      return point.z < depth.rear ? { ...point, z: depth.rear } : point;
    // The lower ring fills the bounds. The upper ring is centred on the
    // next joint. Both touch the same front tangent. Their centres and rear
    // extents therefore vary linearly between the two sections.
    const lower: number = (depth.front + depth.rear) / 2;
    const centre: number = lower + station.share * (to.z - lower);
    if (point.z <= 2 * centre - depth.front || point.z >= depth.front)
      return { ...point, z: centre };
  }
  return point;
}
