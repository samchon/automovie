import type { IAutoMovieMotionInfluence } from "./IAutoMovieMotionInfluence";

/**
 * A weighted writer that adjusts channels of an entity's pose before it over
 * a window: a warp, a balance shift, a look, a reach correction, a clearance
 * push-out, a layer or a contact re-assertion.
 *
 * Modifiers run after every exclusive writer of the action. The stages run in
 * a fixed order (`IAutoMovieMotionModifier.Stage`), and modifiers within one
 * stage run in the order the act lists them. Each modifier's output replaces
 * the pose before it by its influence at that second: rotations by spherical
 * interpolation per joint, positions and travels linearly. Influence 0 leaves
 * the pose unchanged; 1 takes the modifier's output. Unlike an exclusive
 * writer, a modifier may write a channel another modifier writes. A modifier
 * carries no state from one second to the next, so any second can be read
 * alone.
 *
 * @template Channel The channels of the entity's pose.
 * @template Pose The entity's pose.
 */
export interface IAutoMovieMotionModifier<Channel extends string, Pose> {
  /** A name for review and refusals, unique within the act. */
  name: string;

  /** The stage it runs in. */
  stage: IAutoMovieMotionModifier.Stage;

  /** The channels it writes; the output's other channels are ignored. */
  channels: readonly Channel[];

  /** Its weight over time; it writes nothing where the weight is 0. */
  influence: IAutoMovieMotionInfluence;

  /**
   * Plans what is planned once over its window, after every exclusive writer
   * is prepared. The act calls it once, in run order. A plan it cannot make
   * refuses the action.
   *
   * @param props The pose so far at any second.
   */
  prepare?(props: IAutoMovieMotionModifier.IPrepare<Pose>): void;

  /**
   * Its target pose at a second, before the influence weighs it.
   *
   * @param props The pose so far, the second and the pose so far at any
   *   second.
   * @returns The pose; its channels outside `channels` are ignored.
   */
  write(props: IAutoMovieMotionModifier.IWrite<Pose>): Pose;
}

/** Companion types of {@link IAutoMovieMotionModifier}. */
export namespace IAutoMovieMotionModifier {
  /**
   * The stages, in run order: align the root (`warp`), shift the body over
   * its support (`balance`), turn eyes, head and trunk (`aim`), correct limbs
   * toward goals (`reach`), push parts out of colliders (`clear`), add free
   * layers (`layer`), cap joint speeds (`limit`), and re-assert plants, grips
   * and gives (`contact`).
   * Contact runs last, so no earlier stage leaves a held hand or a planted
   * foot off its site.
   */
  export type Stage =
    | "warp"
    | "balance"
    | "aim"
    | "reach"
    | "clear"
    | "layer"
    | "limit"
    | "contact";

  /**
   * What `prepare` reads.
   *
   * @template Pose The entity's pose.
   */
  export interface IPrepare<Pose> {
    /**
     * The pose so far (the exclusive writers and the earlier modifiers) at
     * any second.
     *
     * @param seconds Seconds since the action's start.
     * @returns The pose so far.
     */
    before(seconds: number): Pose;
  }

  /**
   * What `write` reads.
   *
   * @template Pose The entity's pose.
   */
  export interface IWrite<Pose> {
    /** The pose so far at this second. */
    posture: Pose;

    /** Seconds since the action's start. */
    seconds: number;

    /**
     * The pose so far at any second.
     *
     * @param seconds Seconds since the action's start.
     * @returns The pose so far.
     */
    before(seconds: number): Pose;
  }

  /**
   * One second of a modifier stack: the modifiers in run order over the pose
   * the exclusive writers left, and how a modifier writes and blends.
   *
   * @template Channel The channels of the entity's pose.
   * @template Pose The entity's pose.
   * @template Modifier The modifier record.
   */
  export interface IStack<
    Channel extends string,
    Pose,
    Modifier extends IAutoMovieMotionModifier<Channel, Pose>,
  > {
    /** The modifiers in run order (`AutoMovieEngineMotionStack.order`). */
    modifiers: readonly Modifier[];

    /** The pose before the first modifier at this second. */
    posture: Pose;

    /** Seconds since the action's start. */
    seconds: number;

    /** How many of the modifiers run, from the first; all when absent. */
    count?: number;

    /**
     * A modifier's target pose at this second, given the pose so far.
     *
     * @param modifier The modifier.
     * @param index Its place in the run order.
     * @param posture The pose so far at this second.
     * @returns The modifier's target pose.
     */
    write(modifier: Modifier, index: number, posture: Pose): Pose;

    /**
     * The pose so far moved toward a modifier's target on its channels by a
     * weight in (0, 1].
     *
     * @param before The pose so far.
     * @param after The modifier's target pose.
     * @param channels The channels the modifier writes.
     * @param weight The modifier's weight at this second.
     * @returns The blended pose.
     */
    blend(
      before: Pose,
      after: Pose,
      channels: readonly Channel[],
      weight: number,
    ): Pose;
  }
}
