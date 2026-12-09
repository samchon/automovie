import type { IAutoMovieProductionDeliverableGuidePass } from "./IAutoMovieProductionDeliverableGuidePass";
import type { IAutoMovieProductionDeliverablePresentation } from "./IAutoMovieProductionDeliverablePresentation";

/** One authored output obligation the production renders and verifies. */
export type IAutoMovieProductionDeliverable =
  | IAutoMovieProductionDeliverablePresentation
  | IAutoMovieProductionDeliverableGuidePass;
