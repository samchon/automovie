import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { lateralQuadrupedBarrel } from "../quadruped-anatomy/lateralQuadrupedBarrel";
import { posedQuadrupedBarrel } from "../quadruped-anatomy/posedQuadrupedBarrel";
import { surfaceQuadrupedBarrel } from "../quadruped-anatomy/surfaceQuadrupedBarrel";
import { EQUINE_FOAL_UDDER_HANG } from "./EQUINE_FOAL_UDDER_HANG";
import { EQUINE_FOAL_UDDER_SHARE } from "./EQUINE_FOAL_UDDER_SHARE";

/**
 * The mare's udder in a sample, world metres: `EQUINE_FOAL_UDDER_HANG` below
 * the underside of her trunk bar at `EQUINE_FOAL_UDDER_SHARE` of it from the
 * rear.
 */
export function udderEquineFoalArchetype<Id extends string, D extends string>(
  mare: AutoMovieArchetypeRide.IPose<Id, D>,
): IAutoMovieVector3 {
  const trunk: IQuadrupedBarrelBar = posedQuadrupedBarrel(
    mare.archetype,
    "trunk",
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(trunk.to, trunk.from),
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    trunk.from,
    trunk.to,
  )(EQUINE_FOAL_UDDER_SHARE);
  const down: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled({ x: 0, y: -1, z: 0 }, axis, axis.y),
  );
  const belly: number = surfaceQuadrupedBarrel(
    trunk.section,
    lateralQuadrupedBarrel(trunk),
    down,
  ).reach;
  return AutoMovieArchetypeFrame.point(
    mare.placement,
    AutoMovieEngineVector3.addScaled(
      centre,
      down,
      belly + EQUINE_FOAL_UDDER_HANG,
    ),
  );
}
