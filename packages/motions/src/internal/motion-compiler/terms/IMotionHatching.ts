import type {
  IAutoMovieMotionHumanDominance,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

/** What a hatch may know beside its operand. It reads no live state. */
export interface IMotionHatching<Instant extends string = string> {
  /** The operand's address, which every term's path begins with. */
  readonly path: string;

  /** The clock the operand's instants belong to. */
  readonly phases: IAutoMovieMotionHumanPhases<Instant>;

  /** The performer's subject, to tell its own bones from another entity. */
  readonly performer: string;

  /** The sides an operand that names none takes. */
  readonly dominance: IAutoMovieMotionHumanDominance;
}
