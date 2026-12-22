import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IFloorBearing } from "./IFloorBearing";
import { floorSite } from "./floorSite";

/** The site that a part bears with, and the bone that stands for it where the rig has none. */
const SITES: Readonly<Partial<Record<Reader.IContact["part"], readonly [site: string, bone: string]>>> = {
  seat: ["seat", "hips"],
  back: ["back", "chest"],
  chest: ["sternum", "chest"],
  leftLowerLeg: ["kneeLeft", "leftLowerLeg"],
  rightLowerLeg: ["kneeRight", "rightLowerLeg"],
  leftFoot: ["soleLeft", "leftFoot"],
  rightFoot: ["soleRight", "rightFoot"],
  leftHand: ["palmLeft", "leftHand"],
  rightHand: ["palmRight", "rightHand"],
};

/** Read what bears on entry. A part without a site of its own is left to the posture. */
export function enteredBearings(rig: IRig, entry: readonly Reader.IContact[]): IFloorBearing[] {
  const bearings: IFloorBearing[] = [];
  for (const { part, kind, region } of entry) {
    const names: readonly string[] | undefined = SITES[part];
    const site: string | undefined = names?.find((name: string): boolean => floorSite(rig, name) !== undefined);
    if (site && !bearings.some((item: IFloorBearing): boolean => item.part === part)) bearings.push({ part, site, kind, region });
  }
  return bearings;
}
