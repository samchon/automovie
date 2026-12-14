import type { IAutoMovieMotionModifier } from "@automovie/interface";

import { prepareWeight } from "./prepareWeight";

/**
 * Prepare the pose after the stack's modifiers: each, in run order, writes
 * its target from the pose so far and moves that pose toward it on its
 * channels by its weight. A modifier of weight 0 at the second is not
 * written.
 *
 * @param props The modifiers and how they blend.
 * @returns The reader of the pose before them, the second and how a modifier
 *   writes then: the pose after the modifiers.
 */
export function prepareApply<
  Channel extends string,
  Pose,
  Modifier extends IAutoMovieMotionModifier<Channel, Pose>,
>(
  props: Pick<
    IAutoMovieMotionModifier.IStack<Channel, Pose, Modifier>,
    "modifiers" | "count" | "blend"
  >,
): (
  moment: Pick<
    IAutoMovieMotionModifier.IStack<Channel, Pose, Modifier>,
    "posture" | "time" | "write"
  >,
) => Pose {
  const modifiers: readonly Modifier[] = props.modifiers.slice(
    0,
    props.count ?? props.modifiers.length,
  );
  const weights: ((t: number) => number)[] = modifiers.map(
    (modifier: Modifier) => prepareWeight(modifier.influence),
  );
  return (
    moment: Pick<
      IAutoMovieMotionModifier.IStack<Channel, Pose, Modifier>,
      "posture" | "time" | "write"
    >,
  ): Pose => {
    let posture: Pose = moment.posture;
    for (let i: number = 0; i < modifiers.length; ++i) {
      const modifier: Modifier = modifiers[i]!;
      const weight: number = weights[i]!(moment.time);
      if (weight === 0) continue;
      posture = props.blend(
        posture,
        moment.write(modifier, i, posture),
        modifier.channels,
        weight,
      );
    }
    return posture;
  };
}
