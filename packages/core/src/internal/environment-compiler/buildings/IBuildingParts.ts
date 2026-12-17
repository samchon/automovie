import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import type { IBuildingPiece } from "./IBuildingPiece";
import type { IBuildingStairPlan } from "./IBuildingStairPlan";
import type { IBuildingStorey } from "./IBuildingStorey";

/** A whole building in its own frame and its own names. */
export interface IBuildingParts {
  /** Its storeys from the lowest up. */
  readonly storeys: readonly IBuildingStorey[];

  /** Its flights. */
  readonly stairs: readonly IBuildingStairPlan[];

  /** Everything visible, each after the piece that carries it. */
  readonly pieces: readonly IBuildingPiece[];

  /** How its floors sound, or `null` when their material is not stated. */
  readonly acoustic: AutoMovieAcousticMaterial | null;
}
