import type { AutoMovieHumanSkinPreparationStageName } from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "./IHumanSkinSubStageProfile";

/** Who watches a preparation. It decides nothing of the skin. */
export interface IHumanSkinStageObserver {
  /** A stage has ended. */
  readonly lap: (stage: AutoMovieHumanSkinPreparationStageName) => void;

  /** Receive the parts of a stage. Without it none is measured. */
  readonly onSubStage?: (entry: IHumanSkinSubStageProfile) => void;
}
