import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
): (ground: IWalkReachGround, feet: Record<AutoMovieHumanSide, IWalkFootEnd>) => boolean {
  const thighSquared: number = thigh ** 2;
  const lengths: number = thighSquared - shank ** 2;
  const chains: Record<
    AutoMovieHumanSide,
    readonly [IWalkLegCapsulesCapsule | undefined, IWalkLegCapsulesCapsule | undefined]
  > = {
    left: [
      capsules[AutoMovieEngineBoneIndex.leftUpperLeg],
      capsules[AutoMovieEngineBoneIndex.leftLowerLeg],
    ],
    right: [
      capsules[AutoMovieEngineBoneIndex.rightUpperLeg],
      capsules[AutoMovieEngineBoneIndex.rightLowerLeg],
    ],
  };
  return (ground: IWalkReachGround, feet: Record<AutoMovieHumanSide, IWalkFootEnd>): boolean => {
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
        AutoMovieEngineVector3.distance(hip, ankle),
      );
      const n: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(ankle, hip),
        1 / d,
      );
      const x: number = Math.min(
        thigh,
        Math.max(-thigh, (lengths + d ** 2) / (2 * d)),
      );
      const pole: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        poles[side](ground.root, ground.yaw, humanFootHeading(foot.rotation)),
        hip,
      );
      const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        pole,
        AutoMovieEngineVector3.scale(n, AutoMovieEngineVector3.dot(pole, n)),
      );
      const size: number = AutoMovieEngineVector3.length(off);
      const knee: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(hip, AutoMovieEngineVector3.scale(n, x)),
        size > 1e-9
          ? AutoMovieEngineVector3.scale(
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
        const dir: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(to, from),
        );
        parts[side].push({
          from: AutoMovieEngineVector3.add(
            from,
            AutoMovieEngineVector3.scale(dir, capsule.lo),
          ),
          to: AutoMovieEngineVector3.add(
            from,
            AutoMovieEngineVector3.scale(dir, capsule.hi),
          ),
          radius: capsule.radius,
        });
      }
    }
    for (const one of parts.left)
      for (const other of parts.right)
        if (
          AutoMovieEngineMath.segmentSegmentDistance(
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
