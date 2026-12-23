import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  AutoMovieMorphTargetDriverFactor,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMovieMeshMorphTarget,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareEvaluateDrivenCurve } from "../scene-graph/resolve/prepareEvaluateDrivenCurve";
import { BONE_COUNT } from "../skeleton-bones/BONE_COUNT";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";

/**
 * Prepare driven morph target weights, one per target.
 *
 * A joint factor reads its joint's pose angle, a humanoid bone's from `joints`
 * or a helper's from `helpers`, so a corrective takes the same weight whether a
 * pose, a gaze or an expression channel turned the joint, once those are
 * resolved on the pose. An expression factor reads the weight that the caller
 * gives an undriven target.
 *
 * @returns The reader of a pose. `expression` answers an undriven target's
 *   weight by its name. A name without one, or a reader left out, reads zero.
 */
export function prepareMorphTargetWeights(
  targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
): (
  pose: IAutoMoviePose,
  expression?: (target: string) => number | undefined,
) => (number | undefined)[] {
  // Humanoid bones read by their index; helpers by a slot past the bones.
  const helperSlots: Map<AutoMovieSkinHelperBone, number> = new Map();
  function slotOf(joint: AutoMovieSkinJoint): number {
    const bone: number | undefined = BONE_INDEX[joint as AutoMovieHumanoidBone];
    if (bone !== undefined) return bone;
    const helper: AutoMovieSkinHelperBone = joint as AutoMovieSkinHelperBone;
    let slot: number | undefined = helperSlots.get(helper);
    if (slot === undefined) {
      slot = BONE_COUNT + helperSlots.size;
      helperSlots.set(helper, slot);
    }
    return slot;
  }
  type Angles = Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>;
  type Read = (
    angles: readonly (Angles | undefined)[],
    expression: ((target: string) => number | undefined) | undefined,
  ) => number;
  function prepareFactor(factor: AutoMovieMorphTargetDriverFactor): Read {
    const evaluate: (source: number) => number =
      prepareEvaluateDrivenCurve(factor.curve);
    if (factor.type === "expression") {
      const { target } = factor;
      return (_, expression): number => evaluate(expression?.(target) ?? 0);
    }
    const slot: number = slotOf(factor.bone);
    const { axis } = factor;
    return (angles): number => evaluate(angles[slot]?.[axis] ?? 0);
  }
  const weights: readonly (Read | undefined)[] = targets.map(
    ({ driver }): Read | undefined => {
      if (driver === undefined || driver === null) return undefined;
      const factors: readonly Read[] = driver.factors.map(prepareFactor);
      if (factors.length === 1) return factors[0];
      return (angles, expression): number => {
        let product: number = 1;
        for (let i: number = 0; i < factors.length && product !== 0; ++i)
          product *= factors[i]!(angles, expression);
        return product === 0 ? 0 : product;
      };
    },
  );
  const scratch: (Angles | undefined)[] = new Array<Angles | undefined>(
    BONE_COUNT + helperSlots.size,
  ).fill(undefined);
  return (pose, expression): (number | undefined)[] => {
    scratch.fill(undefined);
    for (let i: number = 0; i < pose.joints.length; ++i) {
      const joint: IAutoMovieJointPose = pose.joints[i]!;
      scratch[BONE_INDEX[joint.bone]] = joint;
    }
    if (helperSlots.size !== 0)
      for (const helper of pose.helpers ?? []) {
        const slot: number | undefined = helperSlots.get(helper.bone);
        if (slot !== undefined)
          scratch[slot] = helper satisfies IAutoMovieHelperPose;
      }
    const result: (number | undefined)[] = new Array<number | undefined>(
      weights.length,
    );
    for (let i: number = 0; i < weights.length; ++i)
      result[i] = weights[i]?.(scratch, expression);
    return result;
  };
}
