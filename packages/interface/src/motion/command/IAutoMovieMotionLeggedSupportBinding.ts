import type { IAutoMovieMotionLegged } from "../entity/legged/IAutoMovieMotionLegged";

/** A legged entity and its current support generation. */
export interface IAutoMovieMotionLeggedSupportBinding {
  /** The input category. */
  readonly type: "leggedSupport";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: Pick<
    IAutoMovieMotionLegged.IMove<string, string, string, string>,
    "entity" | "neck" | "tail" | "lean" | "ground"
  >;
}
