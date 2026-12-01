import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { IAutoMovieMotionHumanEvaluation } from "./IAutoMovieMotionHumanEvaluation";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";
import type { IAutoMovieMotionModifier } from "./IAutoMovieMotionModifier";

/**
 * A weighted writer that adjusts channels of a person's posture before it
 * over a window: a warp, a balance shift, a look, a reach correction, a
 * clearance push-out, a layer or a contact re-assertion.
 *
 * It runs after every primitive of the act, by stage and then list order
 * (`AutoMovieMotionHumanAuthoring.STAGES`), and its output replaces the
 * posture before it by its influence at that second: joint rotations by
 * spherical interpolation, the root's position, digit angles and the other
 * scalars linearly (`IAutoMovieMotionModifier`).
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export interface IAutoMovieMotionHumanModifier
  extends IAutoMovieMotionModifier<
    AutoMovieMotionHumanChannel,
    IAutoMovieMotionHumanPosture
  > {
  /**
   * Plans what is planned once over its window, after every primitive is
   * prepared. `AutoMovieMotionHumanAuthoring.act` calls it once, in run
   * order. A plan it cannot make refuses the action.
   *
   * @param props The posture so far at any second.
   */
  prepare?(props: IAutoMovieMotionHumanModifier.IPrepare): void;

  /**
   * Its target posture at a second, before the influence weighs it.
   *
   * @param props The posture so far, the second and the evaluation.
   * @returns The posture; its channels outside `channels` are ignored.
   */
  write(props: IAutoMovieMotionHumanModifier.IWrite): IAutoMovieMotionHumanPosture;
}

/** Companion types of {@link IAutoMovieMotionHumanModifier}. */
export namespace IAutoMovieMotionHumanModifier {
  /** What `prepare` reads. */
  export interface IPrepare
    extends IAutoMovieMotionModifier.IPrepare<IAutoMovieMotionHumanPosture> {
    /**
     * The posture so far (the primitives and the earlier modifiers) at any
     * second, with the plan's resolution and evaluation arguments.
     */
    before: IAutoMovieMotionHumanPrimitive.Reader;
  }

  /** What `write` reads. */
  export interface IWrite
    extends IAutoMovieMotionModifier.IWrite<IAutoMovieMotionHumanPosture> {
    /** The posture so far at any second. */
    before: IAutoMovieMotionHumanPrimitive.Reader;

    /**
     * The evaluation this write is part of; pass it on unchanged and never
     * retain it. Absent outside a performance's evaluation.
     */
    evaluation?: IAutoMovieMotionHumanEvaluation;
  }
}
