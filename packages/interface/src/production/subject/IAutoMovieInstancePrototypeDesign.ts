import type { IAutoMovieModelLod } from "./IAutoMovieModelLod";

/** One reusable weighted model prototype selectable by slots in a logical set. */
export interface IAutoMovieInstancePrototypeDesign {
  /** Stable non-blank id unique inside the set. */
  id: string;

  /** Existing model group id used by this prototype. */
  model: string;

  /**
   * Levels of detail of this prototype's group, finest first, in strictly descending
   * `minimumPixels` with 0 on the last. The order is not checked. Omitted or
   * empty draws `model` at every size.
   */
  lod?: IAutoMovieModelLod[];

  /**
   * Positive deterministic selection weight.
   *
   * @exclusiveMinimum 0
   */
  weight: number;
}
