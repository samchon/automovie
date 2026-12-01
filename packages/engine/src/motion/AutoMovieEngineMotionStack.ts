import type {
  IAutoMovieMotionInfluence,
  IAutoMovieMotionModifier,
} from "@automovie/interface";

import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";

/**
 * The modifier stack of any entity's action: weighted writers run after the
 * exclusive ones, in a fixed stage order and then the order the act lists
 * them, each moving the pose so far toward its own output by its influence.
 *
 * The stack holds no state: every second is a closed evaluation of the pose
 * the exclusive writers left at that second, so a second read alone equals the
 * same second read inside a sweep (the layered blend of Unreal's animation
 * graph and Godot's blend tree, with Unreal's notify-state windows as the
 * influence).
 */
export namespace AutoMovieEngineMotionStack {
  /** The stages in run order (`IAutoMovieMotionModifier.Stage`). */
  export const STAGES: readonly IAutoMovieMotionModifier.Stage[] = [
    "warp",
    "balance",
    "aim",
    "reach",
    "clear",
    "layer",
    "limit",
    "contact",
  ];

  /**
   * The modifiers in run order: by stage, and within a stage in the order
   * given.
   *
   * @param modifiers The modifiers in the act's order.
   * @returns A new array in run order.
   */
  export function order<
    Modifier extends Pick<IAutoMovieMotionModifier<string, unknown>, "stage">,
  >(modifiers: readonly Modifier[]): Modifier[] {
    return STAGES.flatMap((stage: IAutoMovieMotionModifier.Stage): Modifier[] =>
      modifiers.filter(
        (modifier: Modifier): boolean => modifier.stage === stage,
      ),
    );
  }

  /**
   * Prepare an influence's weight: 0 outside its window, the peak between the
   * ramps, and minimum-jerk on each ramp (Flash and Hogan 1985), so the weight
   * and its first two derivatives are continuous wherever a ramp has length.
   *
   * @param influence The influence.
   * @returns The reader of the seconds since the action's start: the weight, in
   *   [0, `peak`].
   */
  export function prepareWeight(
    influence: IAutoMovieMotionInfluence,
  ): (t: number) => number {
    const jerk: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const { rise, fall, peak }: IAutoMovieMotionInfluence = influence;
    const start: number = influence.from;
    const end: number = influence.to;
    return (t: number): number => {
      if (!(start <= t && t < end)) return 0;
      const rising: number = rise > 0 ? jerk.share((t - start) / rise) : 1;
      const falling: number = fall > 0 ? jerk.share((end - t) / fall) : 1;
      return peak * Math.min(rising, falling);
    };
  }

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
      "posture" | "seconds" | "write"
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
        "posture" | "seconds" | "write"
      >,
    ): Pose => {
      let posture: Pose = moment.posture;
      for (let i: number = 0; i < modifiers.length; ++i) {
        const modifier: Modifier = modifiers[i]!;
        const weight: number = weights[i]!(moment.seconds);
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
}
