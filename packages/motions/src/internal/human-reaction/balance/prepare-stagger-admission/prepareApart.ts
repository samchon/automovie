import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../../foot-support/humanFootHeading";
import type {
  IWalkLegCapsulesCapsule,
} from "../../../locomotion/IWalkLegCapsulesCapsule";
import type {
  IWalkLegCapsulesPrepared,
} from "../../../locomotion/IWalkLegCapsulesPrepared";
import type { IWalkFootEnd } from "../../../walk-foot-contacts/IWalkFootEnd";
import type {
  IWalkReachGround,
} from "../../../walking-terrain/IWalkReachGround";
import {
  prepareStaggerKneePole,
} from "../stagger-knots/prepareStaggerKneePole";
import type { IPartsItemEntry } from "./IPartsItemEntry";

/**
 * Prepare whether two planted legs' capsules keep apart.
 *
 * @param poles Each leg's knee hint (`staggerKnots.prepareKneePole`).
 * @param thigh The thigh's length, metres.
 * @param shank The shank's length, metres.
 * @param capsules The bounding capsule of each leg segment, by bone.
 * @returns The reader of whether the capsules of the legs that the ground
 *   carries keep apart.
 */
export function prepareApart(
  poles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareStaggerKneePole>
  >,
  thigh: number,
  shank: number,
  capsules: IWalkLegCapsulesPrepared["capsules"],
): (
  ground: IWalkReachGround,
  feet: Record<AutoMovieHumanSide, IWalkFootEnd>,
) => boolean {
  const thighSquared: number = thigh ** 2;
  const lengths: number = thighSquared - shank ** 2;
  const chains: Record<
    AutoMovieHumanSide,
    readonly [IWalkLegCapsulesCapsule | undefined, IWalkLegCapsulesCapsule | undefined]
  > = {
    left: [
      capsules[AutoMovieCoreBoneIndex.leftUpperLeg],
      capsules[AutoMovieCoreBoneIndex.leftLowerLeg],
    ],
    right: [
      capsules[AutoMovieCoreBoneIndex.rightUpperLeg],
      capsules[AutoMovieCoreBoneIndex.rightLowerLeg],
    ],
  };
  return (
    ground: IWalkReachGround,
    feet: Record<AutoMovieHumanSide, IWalkFootEnd>,
  ): boolean => {
    const parts: Record<AutoMovieHumanSide, IPartsItemEntry[]> = {
      left: [],
      right: [],
    };
    for (const side of ["left", "right"] as const) {
      const hip: IAutoMovieVector3 = ground.hips[side];
      const foot: IWalkFootEnd = feet[side];
      const ankle: IAutoMovieVector3 = foot.ankle;
      const d: number = Math.max(
        1e-9,
        AutoMovieCoreVector3.distance(hip, ankle),
      );
      const n: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(ankle, hip),
        1 / d,
      );
      const x: number = Math.min(
        thigh,
        Math.max(-thigh, (lengths + d ** 2) / (2 * d)),
      );
      const pole: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        poles[side](ground.root, ground.yaw, humanFootHeading(foot.rotation)),
        hip,
      );
      const off: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        pole,
        AutoMovieCoreVector3.scale(n, AutoMovieCoreVector3.dot(pole, n)),
      );
      const size: number = AutoMovieCoreVector3.length(off);
      const knee: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(hip, AutoMovieCoreVector3.scale(n, x)),
        size > 1e-9
          ? AutoMovieCoreVector3.scale(
              off,
              Math.sqrt(Math.max(0, thighSquared - x ** 2)) / size,
            )
          : { x: 0, y: 0, z: 0 },
      );
      const [upper, lower] = chains[side];
      for (const [capsule, from, to] of [
        [upper, hip, knee],
        [lower, knee, ankle],
      ] as const) {
        if (capsule === undefined) return false;
        const dir: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
          AutoMovieCoreVector3.subtract(to, from),
        );
        parts[side].push({
          from: AutoMovieCoreVector3.add(
            from,
            AutoMovieCoreVector3.scale(dir, capsule.lo),
          ),
          to: AutoMovieCoreVector3.add(
            from,
            AutoMovieCoreVector3.scale(dir, capsule.hi),
          ),
          radius: capsule.radius,
        });
      }
    }
    for (const one of parts.left)
      for (const other of parts.right)
        if (
          AutoMovieCoreMath.segmentSegmentDistance(
            one.from,
            one.to,
            other.from,
            other.to,
          ) <
          one.radius + other.radius
        )
          return false;
    return true;
  };
}
