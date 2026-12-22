import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IRig, rigSite } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import type { IFloorPosture } from "./IFloorPosture";
import { bearsWeight } from "./bearsWeight";
import { prepareFloorLowest } from "./prepareFloorLowest";

/**
 * Prepare the root that hangs on some bearings at the origin of a floor.
 *
 * Its level place is the mean of the roots that put each bearing over the
 * origin. Its height lets the lowest solid of a trunk or a shin touch the
 * floor, or puts the hands and feet on it where nothing else bears.
 *
 * @param props.lead The bearings that lead. The hips keep their place when empty.
 * @param props.bearings Every part that bears.
 * @param props.turning Whether the body turns over its own surface.
 */
export function prepareFloorHang(props: {
  rig: IRig;
  lead: readonly IFloorBearing[];
  bearings: readonly IFloorBearing[];
  turning: boolean;
}): (posture: IFloorPosture) => IAutoMovieVector3 {
  const { rig, lead, bearings, turning } = props;
  const names: readonly string[] = lead.length ? lead.map(({ site }: IFloorBearing): string => site) : ["hips"];
  const surface: boolean = turning || lead.some(({ part }: IFloorBearing): boolean => bearsWeight(part));
  const lowest = surface ? prepareFloorLowest(rig, bearings, turning) : null;
  return ({ rotation, bones }: IFloorPosture): IAutoMovieVector3 => {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const name of names) sum = V.add(sum, Q.rotateVector(rotation, rigSite(rig, bones, name)!.position));
    const offset: IAutoMovieVector3 = V.scale(sum, -1 / names.length);
    return lowest ? { ...offset, y: -lowest(bones, rotation) } : offset;
  };
}
