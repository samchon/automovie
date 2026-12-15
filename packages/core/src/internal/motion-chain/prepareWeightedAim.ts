import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import type { IAimRay } from "./IAimRay";
import type { IAimed } from "./IAimed";
import type { ILink } from "./ILink";
import type { ITurn } from "./ITurn";
import { aimDifference } from "./aimDifference";
import { aimShares } from "./aimShares";
import { offsetAimTurn } from "./offsetAimTurn";

/** Ozz Animation 744eb9d99f60 (MIT), ik_aim_job.cc ComputeOffsettedForward and
 * samples/look_at/sample_look_at.cc: carry each corrected ray to the next
 * joint. Godot 7c97c297793c (MIT), scene/3d/aim_modifier_3d.cpp: interpolate
 * the shortest angular correction by the joint's influence.
 */
export function prepareWeightedAim(
  links: readonly ILink[],
  read: IAimed["read"],
  weights: readonly number[] | undefined,
  tolerance: number,
): (
  goal: AutoMovieCoreMotionChain.IAimGoal,
) => IAutoMovieMotionChain.IAimResult {
  if (
    weights !== undefined &&
    (weights.length !== links.length ||
      weights.some((weight: number): boolean => weight < 0 || weight > 1))
  )
    throw new RangeError("Give one aim weight in [0, 1] per link.");
  const explicit: boolean = weights !== undefined;
  const shares: readonly number[] =
    weights === undefined ? aimShares(links) : [...weights];
  return (goal): IAutoMovieMotionChain.IAimResult => {
    if (goal.base.length !== links.length)
      throw new RangeError("A chain solve needs one articulation per link.");
    const rotations: IAutoMovieQuaternion[] = goal.base.map(
      (q, i): IAutoMovieQuaternion =>
        explicit && shares[i] === 0
          ? AutoMovieCoreQuaternion.copy(q)
          : links[i]!.project(AutoMovieCoreQuaternion.normalize(q)),
    );
    let aimed: IAimRay = read(goal.parent, rotations);
    const initial: number = aimDifference(aimed, goal.target).degrees;
    if (initial <= tolerance) return { rotations, residual: initial };
    let parent: IAutoMovieRigidTransform = goal.parent;
    for (let i: number = 0; i < links.length; ++i) {
      const link: ILink = links[i]!;
      const placed: IAutoMovieRigidTransform = link.child(
        parent,
        rotations[i]!,
      );
      const weight: number = shares[i]!;
      if (weight !== 0) {
        const corrected: ITurn | null = offsetAimTurn(
          aimed,
          placed.position,
          goal,
        );
        if (corrected !== null && corrected.degrees > 0) {
          const rotation: IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.prepareAxisAngle(corrected.axis)(
              corrected.degrees * weight,
            );
          rotations[i] = link.spun(parent, rotations[i]!, rotation);
          parent = link.child(parent, rotations[i]!);
          const delta: IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.multiply(
              parent.rotation,
              AutoMovieCoreQuaternion.inverse(placed.rotation),
            );
          aimed = {
            origin: AutoMovieCoreVector3.add(
              placed.position,
              AutoMovieCoreQuaternion.rotateVector(
                delta,
                AutoMovieCoreVector3.subtract(aimed.origin, placed.position),
              ),
            ),
            direction: AutoMovieCoreQuaternion.rotateVector(
              delta,
              aimed.direction,
            ),
          };
          continue;
        }
      }
      parent = placed;
    }
    return { rotations, residual: aimDifference(aimed, goal.target).degrees };
  };
}
