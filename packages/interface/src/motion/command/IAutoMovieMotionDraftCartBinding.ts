import type { IAutoMovieMotionAnimalDraft } from "../entity/animal/IAutoMovieMotionAnimalDraft";

/** A cart, its hitch and the support generation. */
export interface IAutoMovieMotionDraftCartBinding {
  /** The input category. */
  readonly type: "draftCart";

  /** Name in the binding environment. */
  readonly name: string;

  /** Revision of this binding. Advance it whenever an observed input changes. */
  readonly generation: number;

  /** Owned inputs, stable for this generation and its returned readers. */
  readonly value: IAutoMovieMotionAnimalDraft.ICart<string>;
}
