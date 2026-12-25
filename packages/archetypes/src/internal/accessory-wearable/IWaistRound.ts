import type { IAutoMovieModelBend } from "@automovie/interface";

/** A strap round a waist. */
export interface IWaistRound {
  /** Length round the waist itself, metres. */
  inside: number;

  /** Length of the strap once round it, metres. */
  around: number;

  /**
   * Length of the strap on its second round, metres.
   *
   * @param angle How far round the oval it goes from the front, degrees.
   */
  past(angle: number): number;

  /**
   * How a strap that lies flat bends to go round, from its free end on.
   *
   * @param strap Its length, metres.
   */
  closing(strap: number): Required<Pick<IAutoMovieModelBend, "turn" | "form">>;
}
