import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { IQuadrupedBarrelBar } from "../quadruped-anatomy/IQuadrupedBarrelBar";
import { lateralQuadrupedBarrel } from "../quadruped-anatomy/lateralQuadrupedBarrel";
import { posedQuadrupedBarrel } from "../quadruped-anatomy/posedQuadrupedBarrel";
import { surfaceQuadrupedBarrel } from "../quadruped-anatomy/surfaceQuadrupedBarrel";

/**
 * The mare's udder in a sample, world metres: `HANG` below the underside of her
 * trunk bar at `UDDER` of it from the rear.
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
  )(UDDER);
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
    AutoMovieEngineVector3.addScaled(centre, down, belly + HANG),
  );
}

/**
 * The udder's place along the mare's trunk bar from its rear end, a share of
 * the bar: authored.
 */
const UDDER: number = 0.3;

/**
 * How far the udder hangs below the barrel's underside, metres: authored, the
 * coarse body draws no udder.
 */
const HANG: number = 0.15;
