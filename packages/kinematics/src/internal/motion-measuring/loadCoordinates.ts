import { AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { IWeighedBody } from "./IWeighedBody";
import type { IWrench } from "./IWrench";
import { addWrench } from "./addWrench";

/**
 * Sum what the links of a body need from their ends inward.
 *
 * A joint gives what all links behind it need together. The part of it along the direction
 * in which a coordinate moves is the load of this coordinate. This is the inward half of
 * the recursion of Newton and Euler. A link that came off hands nothing on.
 *
 * @param wrenches What each link needs from its own body, about the centre of mass.
 */
export function loadCoordinates(
  { rig, moved, centre }: IWeighedBody,
  wrenches: readonly IWrench[],
): ICoordinateLoads {
  const { cross, dot, subtract } = AutoMovieGeometryVector3;
  const sums: IWrench[] = [...wrenches];
  for (let link: number = sums.length - 1; link > 0; --link) {
    if (moved.parted.has(link)) continue;
    const { parent } = rig.links[link]!;
    sums[parent] =
      addWrench(sums[parent]!, sums[link]!, 1, { x: 0, y: 0, z: 0 });
  }
  const loads: Float64Array = Float64Array.from(
    moved.freedoms,
    (freedom, coordinate) => {
      if (!freedom) return 0;
      const { force, moment } = sums[rig.coordinates[coordinate]!.link]!;
      if (freedom.slides) return dot(freedom.axis, force);
      return dot(
        freedom.axis,
        subtract(moment, cross(subtract(freedom.point, centre), force)),
      );
    },
  );
  return { loads, root: sums[0]! };
}

/** What the joints of a body and its root have to give. */
interface ICoordinateLoads {
  /** Newtons or newton metres of each coordinate toward greater values, 0 for one that moves no link. */
  readonly loads: Float64Array;

  /** What is left for the root, with its moment about the centre of mass. */
  readonly root: IWrench;
}
