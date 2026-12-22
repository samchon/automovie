import type { IAutoMovieMotionHumanBase as Base, IAutoMovieVector3 } from "@automovie/interface";

import { supportSite } from "../human-support/supportSite";
import type { IFloorBearing } from "./IFloorBearing";

/**
 * Read a declared effector as a bearing on the floor.
 *
 * @param at The world place that the declaration states.
 * @returns `undefined` for an effector that has no bearing site.
 */
export function declaredBearing(effector: Base.ISupportEffector, at?: IAutoMovieVector3): IFloorBearing | undefined {
  const site: string | undefined = supportSite(effector);
  if (!site) return undefined;
  switch (effector.type) {
    case "foot": return { part: `${effector.side}Foot`, site, kind: "plant", at };
    case "hand": return { part: `${effector.side}Hand`, site, kind: "bear", at };
    case "knee": return { part: `${effector.side}LowerLeg`, site, kind: "bear", at };
    case "pelvis": return { part: "seat", site, kind: "seat", at };
    case "back": case "chest": return { part: effector.type, site, kind: "lie", at };
    case "elbow": case "forearm": case "head": case "held":
    case "implied": case "region": case "shin": case "worn": return undefined;
  }
}
