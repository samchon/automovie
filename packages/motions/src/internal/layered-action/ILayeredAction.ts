import type {
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanChance,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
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

  /** What moves the arms, the hands and the free leg; nothing when absent. */
  limbs?: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /** What the limbs do to a prop or a partner; nothing when absent. */
  effects?: readonly IAutoMovieMotionHumanOperand<Instant>[];

  /** What happens instead of all this when a chance falls; nothing when absent. */
  instead?: {
    /** The chance, which the compiler draws from the seed. */
    when: IAutoMovieMotionHumanChance;

    /** The other action, which plays over or alone as this one does. */
    play: Omit<ILayeredAction<string>, "overlay">;
  };
}
