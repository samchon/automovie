import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreRomTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanColliderPlacementPlace } from "../collider-placement/prepareHumanColliderPlacementPlace";
import { prepareOmitHumanLimbs } from "../limb-chain-placement/prepareOmitHumanLimbs";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { readHumanBone } from "./readHumanBone";

/**
 * The least shoulder abduction that keeps a carrying arm's forearm clear of
 * the trunk, degrees: the arm hung with its elbow flexed by the carry's angle
 * on the body's quiet stance (`stand`), its forearm's colliders at least the
 * skin the tangle audit allows (`AutoMovieCoreFilmTolerance.SELF`) from
 * every collider of the trunk, so a carry place never leaves the forearm in
 * the waist. Found as the crossing of the forearm's signed clearance (its
 * least signed distance to the trunk less that skin, continuous in the
 * abduction) between none and the shoulder's range, closed by the Illinois
 * false position (`AutoMovieCoreMath.bracketedCrossing`, the bracketed root
 * search the motion skill asks for in place of bisecting a yes-or-no reading)
 * until the bracket is no wider than the resolution to which a solver
 * resolves a joint's angle (`AutoMovieCoreRomTolerance`); the clear end is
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
  const trunk: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
  ];
  const posture: IAutoMovieMotionHumanPosture = prepareStandPosture(body)(
    { x: 0, y: 0, z: 0 },
    0,
  );
  const left: boolean = side === "left";
  const limbs: IAutoMovieMotionHumanPosture.LimbGoals = prepareOmitHumanLimbs([
    left ? "leftArm" : "rightArm",
  ])(posture.limbs);
  const forearm: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  // The stance fixes the root. Neither leg nor the other arm enters a
  // forearm-to-trunk distance, even as the search changes the shoulder.
  const demand: AutoMovieHumanoidBone[] = [...trunk, forearm];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body, demand);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    demand,
  );
  const upperArm: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowered: readonly [number, number, number] = [flexion, 0, 0];
  const straight: readonly [number, number, number] = [0, 0, 0];
  // The forearm's colliders and the trunk's, by their place in the placement's
  // order, which is the body's segment order, and the distance of each shape
  // pair, taken once from the segments' shapes.
  const segments: readonly IAutoMovieMotionHumanColliders.ISegment[] =
    body.colliders.segments;
  const place: ReturnType<typeof prepareHumanColliderPlacementPlace<number>> =
    prepareHumanColliderPlacementPlace(
      segments,
      (_, index): number => index,
      (bone): boolean => demand.includes(bone),
    );
  const pairs: {
    arm: number;
    other: number;
    distance: (
      poseA: IAutoMovieRigidTransform,
      poseB: IAutoMovieRigidTransform,
    ) => number;
  }[] = segments.flatMap(
    (
      arm: IAutoMovieMotionHumanColliders.ISegment,
      i: number,
    ): (typeof pairs)[number][] =>
      arm.bone !== forearm
        ? []
        : segments.flatMap(
            (
              other: IAutoMovieMotionHumanColliders.ISegment,
              j: number,
            ): (typeof pairs)[number][] =>
              !trunk.some((bone) => bone === other.bone)
                ? []
                : arm.shapes.flatMap(
                    (a: IAutoMoviePhysicalShape): (typeof pairs)[number][] =>
                      other.shapes.map(
                        (b: IAutoMoviePhysicalShape): (typeof pairs)[number] => ({
                          arm: i,
                          other: j,
                          distance:
                            AutoMovieCorePhysics.preparePhysicalShapePairDistance(
                              a,
                              b,
                            ),
                        }),
                      ),
                  ),
          ),
  );
  // The forearm's least signed distance to the trunk less the skin at an
  // abduction, metres: negative where it sinks within the skin.
  function clearance(abduction: number): number {
    const bones: IAutoMovieResolvedBones = posed(
      resolve({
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
    const placed: (IAutoMovieRigidTransform | undefined)[] = [];
    for (const { prepared, pose } of place(bones)) placed[prepared] = pose;
    let least: number = Infinity;
    for (const { arm, other, distance } of pairs) {
      const a: IAutoMovieRigidTransform | undefined = placed[arm];
      const b: IAutoMovieRigidTransform | undefined = placed[other];
      if (a !== undefined && b !== undefined)
        least = Math.min(least, distance(a, b));
    }
    return least - AutoMovieCoreFilmTolerance.SELF;
  }
  const range: number =
    AutoMovieCoreKinematics.getConstraint(
      upperArm,
      readHumanBone(body, upperArm)?.constraint ?? null,
    )?.abduction?.max ?? 90;
  const plumb: number = clearance(0);
  if (plumb >= 0) return 0;
  const widest: number = clearance(range);
  if (widest < 0) return range;
  return AutoMovieCoreMath.bracketedCrossing({
    f: clearance,
    past: (value: number): boolean => value >= 0,
    low: 0,
    high: range,
    known: { low: plumb, high: widest },
    tolerance: AutoMovieCoreRomTolerance,
  }).high;
}
