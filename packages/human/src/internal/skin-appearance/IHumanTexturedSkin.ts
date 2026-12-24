import type { IAutoMovieModel } from "@automovie/interface";

import type { IHumanAppearanceFinding } from "../appearance-model/IHumanAppearanceFinding";

/** A prepared skin's model with its authored appearance carried inside it. */
export interface IHumanTexturedSkin {
  /**
   * The model to draw or export. Its skin and irises are already coloured, so no
   * skin paint layer may be added.
   */
  readonly model: IAutoMovieModel;

  /**
   * Prepared vertex behind each vertex of the model's body. The first entries are
   * the prepared vertices in order.
   */
  readonly sources: Int32Array;

  /**
   * Largest gamut clip of the resolved tone, linear channel units.
   *
   * @minimum 0
   */
  readonly clipped: number;

  /** Where the drawn skin departs from the authored one. */
  readonly findings: readonly IHumanAppearanceFinding[];
}
