import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanCollidersReading } from "../../posture/internal/HumanColliders";
import { resolveHumanTrunk } from "./resolveHumanTrunk";
import type { IHumanTrunkReading } from "./IHumanTrunkReading";
import type { IHumanTrunkSurface } from "./IHumanTrunkSurface";
import { humanTrunkSurfaceOf } from "./humanTrunkSurfaceOf";

/*
 * Read several regions or ray hits against one unchanged authored trunk. The
 * reading belongs to one synchronous operation and must be released before
 * its posture, body, skeleton or profile changes.
 * Parameter body: The unchanged body.
 * Parameter posture: The unchanged authored posture; limb goals remain ignored.
 * Parameter requested: Bones used by the operation; all when absent. Include
 * every region bone and, for rays, all midline collider bones the reading
 * will use.
 * Parameter resolution: Optional exact FK source borrowed during `resolve`.
 * The returned reader keeps the resolved bones.
 * Returns: The resolved bones and region/ray readers borrowing them.
 */
export function prepareHumanTrunk(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  requested?: ReadonlySet<AutoMovieHumanoidBone>,
  resolution?: IAutoMoviePoseResolution.ISource,
): IHumanTrunkReading {
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = resolveHumanTrunk(
    body,
    posture,
    undefined,
    resolution,
    requested,
  );
  return reading(body, bones);
}

/*
 * Bind actual resolved frames in a scope that cannot retain the parent FK
 * loan.
 */
function reading(
  body: IAutoMovieMotionHumanBody,
  bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
): IHumanTrunkReading {
  // The midline colliders are placed once on these fixed frames; every ray
  // then only casts against them.
  const midline: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    Array.from(bones).filter(
      ([bone]: [AutoMovieHumanoidBone, IAutoMovieResolvedBone]): boolean =>
        MIDLINE.includes(bone),
    ),
  );
  const cast: (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ) => IAutoMovieMotionHumanColliders.IHit | undefined = humanCollidersReading(
    body,
    midline,
  ).cast;
  return {
    bones,
    region: (region: AutoMovieHumanoidRegion): IHumanTrunkSurface => {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        body.surfaces.regions[region];
      return humanTrunkSurfaceOf(frame, bones.get(frame.bone)!);
    },
    surface: (
      from: IAutoMovieVector3,
      toward: IAutoMovieVector3,
    ): IHumanTrunkSurface => {
      const hit: IAutoMovieMotionHumanColliders.IHit | undefined = cast(
        from,
        toward,
        2 * body.measure.stature,
      );
      if (hit === undefined)
        throw new Error(
          `No trunk surface lies along the ray from (${from.x.toFixed(3)}, ${from.y.toFixed(3)}, ${from.z.toFixed(3)}) m`,
        );
      return { point: hit.point, normal: hit.normal };
    },
  };
}

/*
 * The bones a trunk ray is tested against: the midline ones, none with a side.
 */
const MIDLINE: readonly AutoMovieHumanoidBone[] = [
  "hips",
  "spine",
  "chest",
  "upperChest",
  "neck",
  "head",
  "jaw",
];
