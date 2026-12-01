import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * The twist a flat hand's thumb metacarpal turns by so the thumb clears the
 * palmar plane: the nominal flat hand's distal thumb projects past the palm, so
 * the metacarpal turns within its own twist range until the thumb's skin lies
 * on the palm's side of the plane, or to the clinical limit that leaves it
 * least past the plane when no twist clears it. Only the local shape of the
 * hand matters: the thumb is read in its palm plane, with the wrist, its
 * contact and every other finger left in place. The twist is bisected to the
 * engine's joint-angle resolution.
 * Parameter body: The body.
 * Parameter shape: The posture whose root and heading the hand is read in.
 * Parameter side: The hand.
 * Returns: The twist added to the flat shape's thumb metacarpal, degrees; zero
 * when the rig gives that joint no twist range or the flat thumb already
 * clears the palm.
 */
export function bendFloorThumb(
  body: IAutoMovieMotionHumanBody,
  shape: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): number {
  const thumb: AutoMovieHumanoidBone = `${side}ThumbMetacarpal`;
  const range: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      thumb,
      body.bones.get(thumb)?.constraint ?? null,
    )?.twist;
  if (range === null || range === undefined) return 0;
  const requested: ReadonlySet<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>([
      `${side}Hand`,
      thumb,
      `${side}ThumbProximal`,
      `${side}ThumbDistal`,
    ]);
  const read: IHumanPoseBones = preparePoseBones(
    body,
    requested,
  );
  const place: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(body, requested);
  const straight: ReturnType<typeof HumanHandShape> = HumanHandShape(
    side,
    "flat",
  );
  const base: readonly [number, number, number] = straight[thumb]!;
  function penetration(twist: number): number {
    const pose: IAutoMovieMotionHumanPosture = {
      ...shape,
      limbs: {},
      joints: { ...straight, [thumb]: [base[0], base[1], twist] },
    };
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      read(
        resolveHumanPosture(
          body,
          pose,
          undefined,
          {},
          undefined,
          requested,
        ).pose,
      );
    const palm: ReturnType<typeof HumanHand.frame> = HumanHand.frame(
      body,
      bones,
      side,
      "palm",
      "flat",
    );
    let highest: number = -Infinity;
    for (const part of place(bones))
      if (part.bone !== `${side}Hand`)
        for (const collider of part.shapes)
          highest = Math.max(
            highest,
            AutoMovieEnginePhysics.physicalShapeSpan(
              part.pose,
              collider,
              palm.normal,
            )[1],
          );
    return highest - AutoMovieEngineVector3.dot(palm.point, palm.normal);
  }
  if (penetration(base[2]) <= 0) return 0;
  const lower: number = penetration(range.min);
  const upper: number = penetration(range.max);
  const limit: number = (lower < upper ? range.min : range.max) - base[2];
  const sign: number = Math.sign(limit);
  return Math.min(lower, upper) > 0
    ? limit
    : sign *
        AutoMovieEngineMath.bracketedBisection(
          (offset: number): boolean => penetration(base[2] + sign * offset) > 0,
          0,
          Math.abs(limit),
          AutoMovieEngineRomTolerance,
        );
}
