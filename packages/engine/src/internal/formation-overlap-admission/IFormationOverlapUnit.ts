import type {
  IAutoMovieFormationPlacement,
  IAutoMovieModelColumn,
} from "@automovie/interface";

import type { AutoMovieEnginePopulationFormation } from "../../populationRuntime/AutoMovieEnginePopulationFormation";
import type { IFormationMemberPoint } from "../validation-shared/IFormationMemberPoint";

/**
 * Describe one staged unit with source order, borrowed placement, selected
 * members and every tier's columns.
 *
 * The row joins spatial placement to tier-aware clearance without a second
 * runtime model.
 *
 * Member and column inventories are sampled proxies, not native geometry.
 *
 * Order index, rest points and tier column meanings are documented.
 *
 * Population depends on at most4096 members and authored tier/column counts.
 *
 * One unit row is shared by all its placements within the overlap call.
 *
 * The validation owns wrappers while placement/model owners retain borrowed
 * source data.
 */
export interface IFormationOverlapUnit {
  /**
   * Position in the shot's own order, which is the order refusals come in.
   */
  index: number;

  /**
   * The staged unit itself.
   */
  formation: IAutoMovieFormationPlacement & {
    lod: ReadonlyArray<{ runtimeModel: string }>;
  };

  /**
   * Where each measured member stands at rest, with the slot it is.
   */
  members: ReadonlyArray<IFormationMemberPoint>;

  /** Unit motion and grounded placements, held together. */
  motion: AutoMovieEnginePopulationFormation.IFormationMotionReader;
  slots: AutoMovieEnginePopulationFormation.IFormationSlots;

  /**
   * Columns of every runtime one of its members may be drawn as.
   */
  tiers: ReadonlyArray<readonly IAutoMovieModelColumn[]>;
}
