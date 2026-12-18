import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanChance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanWhenOneFooted,
} from "@automovie/interface";

/**
 * An action as its clock and the operations of its layers.
 *
 * @template Instant The instants the phases name.
 */
export interface ILayeredAction<Instant extends string>
  extends Pick<
    IAutoMovieMotionHumanBinding,
    "accepts" | "balance" | "decisive" | "family" | "interrupts" | "partners" | "yields"
  > {
  /** The phases and the names of their instants. */
  timing: IAutoMovieMotionHumanPhases.ISequence<
    Exclude<Instant, "start" | "end">,
    string
  >;

  /** Play over another action, which keeps every other channel; alone when absent. */
  overlay?: boolean;

  /** What moves the feet and the trunk; nothing when absent. */
  body?: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /**
   * Whether each operation of the body lies over the ones before it, as a
   * jump's push, flight and landing do. Such a body starts from the entered
   * body itself rather than over the entered base. The operations act on the
   * entered body each on its own when absent. What plays instead is declared
   * the same way.
   */
  chained?: boolean;

  /** What moves the arms, the hands and the free leg; nothing when absent. */
  limbs?: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /** What the limbs do to a prop or a partner; nothing when absent. */
  effects?: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /**
   * What happens instead of all this when a chance falls or the action is
   * entered on one foot; nothing when absent.
   */
  instead?: {
    /** The chance, which the compiler draws from the seed, or the footing. */
    when: IAutoMovieMotionHumanChance | IAutoMovieMotionHumanWhenOneFooted;

    /** The other action, which plays over or alone as this one does. */
    play: Omit<ILayeredAction<string>, "overlay">;
  };
}
