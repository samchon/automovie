import type { AutoMovieHumanSide, IAutoMovieGarmentPanel, IAutoMovieVector2 } from "@automovie/interface";

export interface ITrouserPanel extends IAutoMovieGarmentPanel {
  readonly side: AutoMovieHumanSide;
  readonly face: 1 | -1;
  readonly rows: readonly (readonly IAutoMovieVector2[])[];
}
