import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { standPosture } from "../../compose/locomotion/stand";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { omitHumanLimbs } from "../../posture/internal/omitHumanLimbs";

/*
 * The least shoulder abduction that keeps a carrying arm's forearm clear of
 * the trunk, degrees: the arm hung with its elbow flexed by the carry's angle
 * on the body's quiet stance (`stand`), its forearm's colliders at least the
 * skin the tangle audit allows (`AutoMovieEngineFilmTolerance.SELF`) from
 * every collider of the trunk, so a carry place never leaves the forearm in
 * the waist. Found as the crossing of the forearm's signed clearance (its
 * least signed distance to the trunk less that skin, continuous in the
 * abduction) between none and the shoulder's range, closed by the Illinois
 * false position (`AutoMovieEngineMath.bracketedCrossing`, the bracketed root
 * search the motion skill asks for in place of bisecting a yes-or-no reading)
 * until the bracket is no wider than the resolution to which a solver
 * resolves a joint's angle (`AutoMovieEngineRomTolerance`); the clear end is
 * kept. A forearm that clears at none keeps none, and one that clears nowhere
 * within the range takes the range. It depends on the body, the side and the
 * flexion alone, so a command solves it once and passes it on.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter flexion: The carry's elbow flexion, degrees.
 * Returns: Degrees.
 */
export function solveHumanCarryAbduction(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  flexion: number,
): number {
  // The trunk's bones, which a carrying forearm keeps clear of.
  function trunk(bone: AutoMovieHumanoidBone): boolean {
    return (
      bone === "hips" ||
      bone === "spine" ||
      bone === "chest" ||
      bone === "upperChest" ||
      bone === "neck"
    );
  }
  const posture: IAutoMovieMotionHumanPosture = standPosture(
    body,
    { x: 0, y: 0, z: 0 },
    0,
  );
  const left: boolean = side === "left";
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = omitHumanLimbs(
    posture.limbs,
    [left ? "leftArm" : "rightArm"],
  );
  const forearm: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const upperArm: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowered: readonly [number, number, number] = [flexion, 0, 0];
  const straight: readonly [number, number, number] = [0, 0, 0];
  // The forearm's least signed distance to the trunk less the skin at an
  // abduction, metres: negative where it sinks within the skin.
  function clearance(abduction: number): number {
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(body, {
        ...posture,
        limbs,
        joints: left
          ? {
              ...posture.joints,
              leftUpperArm: [0, abduction, 0],
              leftLowerArm: lowered,
              leftHand: straight,
            }
          : {
              ...posture.joints,
              rightUpperArm: [0, abduction, 0],
              rightLowerArm: lowered,
              rightHand: straight,
            },
      }).pose,
    );
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      HumanColliderPlacement(body, bones);
    let least: number = Infinity;
    for (const arm of placed)
      if (arm.bone === forearm)
        for (const other of placed)
          if (trunk(other.bone))
            for (const a of arm.shapes)
              for (const b of other.shapes)
                least = Math.min(
                  least,
                  AutoMovieEnginePhysics.physicalShapePairDistance(
                    arm.pose,
                    a,
                    other.pose,
                    b,
                  ),
                );
    return least - AutoMovieEngineFilmTolerance.SELF;
  }
  const range: number =
    AutoMovieEngineKinematics.getConstraint(
      upperArm,
      readHumanBone(body, upperArm)?.constraint ?? null,
    )?.abduction?.max ?? 90;
  const plumb: number = clearance(0);
  if (plumb >= 0) return 0;
  const widest: number = clearance(range);
  if (widest < 0) return range;
  return AutoMovieEngineMath.bracketedCrossing({
    f: clearance,
    past: (value: number): boolean => value >= 0,
    low: 0,
    high: range,
    known: { low: plumb, high: widest },
    tolerance: AutoMovieEngineRomTolerance,
  }).high;
}
