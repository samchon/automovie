import type { IAutoMovieHumanEffectorPointLimit } from "@automovie/interface";

import type { IHumanArmBase } from "../../internal/arm-trajectory/kinematics/IHumanArmBase";
import { prepareHumanContactFreedomMirrored } from "../../internal/contact-freedom/prepareHumanContactFreedomMirrored";
import { flip as humanArmMirrorFlip } from "./human-arm-mirror/flip";
import { framed as humanArmMirrorFramed } from "./human-arm-mirror/framed";
import { mirrored as humanArmMirrorMirrored } from "./human-arm-mirror/mirrored";
import { opposite as humanArmMirrorOpposite } from "./human-arm-mirror/opposite";
import { turn as humanArmMirrorTurn } from "./human-arm-mirror/turn";
import type { IRest as IHumanArmTrajectoryModelRest } from "./human-arm-trajectory-model/IRest";
import type { ISite as IHumanArmTrajectoryModelSite } from "./human-arm-trajectory-model/ISite";
import type { IArm as IHumanArmTrajectoryArm } from "./human-arm-trajectory/IArm";
import type { IProblem as IHumanArmTrajectoryProblem } from "./human-arm-trajectory/IProblem";

/**
 * A problem in the mirror image of its world: every arm on the other side,
 * its sites, rests and bases mirrored.
 * Parameter problem: The problem.
 * Returns: Its mirror image, each base and site mirrored once.
 */
export function mirrorHumanArmTrajectory(
  problem: IHumanArmTrajectoryProblem,
): IHumanArmTrajectoryProblem {
  const mirrorFreedom = prepareHumanContactFreedomMirrored(humanArmMirrorFlip);
  return {
    ...problem,
    bases: reflect(problem.bases, humanArmMirrorMirrored),
    ...(problem.material === undefined
      ? {}
      : {
          material: {
            at: (t: number): IHumanArmBase =>
              humanArmMirrorMirrored(problem.material!.at(t)),
            bones: problem.material.bones.map((bone: string | undefined) =>
              bone === undefined ? undefined : humanArmMirrorOpposite(bone),
            ),
          },
        }),
    arms: problem.arms.map(
      (arm: IHumanArmTrajectoryArm): IHumanArmTrajectoryArm => ({
        ...arm,
        side: arm.side === "left" ? "right" : "left",
        sites: reflect(
          arm.sites,
          (
            s: IHumanArmTrajectoryModelSite | undefined,
          ): IHumanArmTrajectoryModelSite | undefined =>
            s === undefined ? undefined : mirroredSite(s, mirrorFreedom),
        ),
        ...(arm.rests === undefined
          ? {}
          : {
              rests: arm.rests.map(
                (
                  r: IHumanArmTrajectoryModelRest,
                ): IHumanArmTrajectoryModelRest => ({
                  ...r,
                  on: humanArmMirrorOpposite(r.on),
                }),
              ),
            }),
        // The held object in the hand's frame, mirrored as the site's contact
        // is.
        ...(arm.held === undefined
          ? {}
          : { held: humanArmMirrorFramed(arm.held) }),
      }),
    ),
  };
}

/** Preserve a run of the same immutable base or contact across reflection. */
function reflect<T>(source: readonly T[], mirror: (item: T) => T): T[] {
  const result: T[] = [];
  for (let i: number = 0; i < source.length; ++i)
    result.push(i > 0 && source[i] === source[i - 1]
      ? result[i - 1]!
      : mirror(source[i]!));
  return result;
}

/**
 * A site's mirror image across the world's x = 0 plane.
 */
function mirroredSite(
  site: IHumanArmTrajectoryModelSite,
  mirrorFreedom: ReturnType<typeof prepareHumanContactFreedomMirrored>,
): IHumanArmTrajectoryModelSite {
  return {
    ...site,
    point: humanArmMirrorFlip(site.point),
    contact: humanArmMirrorFlip(site.contact),
    ...(site.limits === undefined
      ? {}
      : {
          limits: site.limits.map(
            (
              limit: IAutoMovieHumanEffectorPointLimit,
            ): IAutoMovieHumanEffectorPointLimit => ({
              ...limit,
              contact: humanArmMirrorFlip(limit.contact),
            }),
          ),
        }),
    ...(site.rotation === undefined
      ? {}
      : { rotation: humanArmMirrorTurn(site.rotation) }),
    // The freedom's directions are in the hand's frame, mirrored as the
    // contact is.
    ...(site.freedom === undefined
      ? {}
      : { freedom: mirrorFreedom(site.freedom) }),

    // A site riding another arm's segment, in that segment's own frame.
    ...(site.on === undefined
      ? {}
      : {
          on: {
            ...site.on,
            point: humanArmMirrorFlip(site.on.point),
            ...(site.on.normal === undefined
              ? {}
              : { normal: humanArmMirrorFlip(site.on.normal) }),
            ...(site.on.rotation === undefined
              ? {}
              : { rotation: humanArmMirrorTurn(site.on.rotation) }),
          },
        }),
  };
}
