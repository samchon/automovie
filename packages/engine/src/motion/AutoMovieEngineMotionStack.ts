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
    return modifiers
      .map((modifier: Modifier, index: number): [Modifier, number] => [
        modifier,
        STAGES.indexOf(modifier.stage) * modifiers.length + index,
      ])
      .sort(
        (a: [Modifier, number], b: [Modifier, number]): number => a[1] - b[1],
      )
      .map((pair: [Modifier, number]): Modifier => pair[0]);
  }

  /**
   * An influence's weight at a second: 0 outside its window, the peak between
   * the ramps, and minimum-jerk on each ramp (Flash and Hogan 1985), so the
   * weight and its first two derivatives are continuous wherever a ramp has
   * length.
   *
   * @param influence The influence.
   * @param seconds Seconds since the action's start.
   * @returns The weight, in [0, `peak`].
   */
  export function weight(
    influence: IAutoMovieMotionInfluence,
    seconds: number,
  ): number {
    if (seconds < influence.from || seconds > influence.to) return 0;
    const rising: number =
      influence.rise > 0
        ? AutoMovieEngineMotionSampling.minimumJerkShare(
            (seconds - influence.from) / influence.rise,
          )
        : 1;
    const falling: number =
      influence.fall > 0
        ? AutoMovieEngineMotionSampling.minimumJerkShare(
            (influence.to - seconds) / influence.fall,
          )
        : 1;
    return influence.peak * Math.min(rising, falling);
  }

  /**
   * The pose at a second after the stack's modifiers: each, in run order,
   * writes its target from the pose so far and moves that pose toward it on
   * its channels by its weight. A modifier of weight 0 at the second is not
   * written.
   *
   * @param props The modifiers, the pose before them, the second and how a
   *   modifier writes and blends.
   * @returns The pose after the modifiers.
   */
  export function apply<
    Channel extends string,
    Pose,
    Modifier extends IAutoMovieMotionModifier<Channel, Pose>,
  >(props: IAutoMovieMotionModifier.IStack<Channel, Pose, Modifier>): Pose {
    let posture: Pose = props.posture;
    const count: number = props.count ?? props.modifiers.length;
    for (let i: number = 0; i < count; ++i) {
      const modifier: Modifier = props.modifiers[i]!;
      const w: number = weight(modifier.influence, props.seconds);
      if (w === 0) continue;
      posture = props.blend(
        posture,
        props.write(modifier, i, posture),
        modifier.channels,
        w,
      );
    }
    return posture;
  }
}
