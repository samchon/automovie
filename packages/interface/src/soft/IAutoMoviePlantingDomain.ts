import type { IAutoMovieModelShapePattern } from "../model/declaration/IAutoMovieModelShapePattern";
import type { IAutoMoviePlantingFooting } from "./IAutoMoviePlantingFooting";
import type { IAutoMoviePlantingLimits } from "./IAutoMoviePlantingLimits";
import type { IAutoMoviePlantingOrgan } from "./IAutoMoviePlantingOrgan";

/**
 * One deterministic planting recipe: a growth of limbs, as far as it has come and in
 * the form it is trimmed to, and the organs that the limbs bear.
 *
 * There is **no species catalogue** here, and there will not be one. A fern, a
 * ficus, a wall of ivy and an aquatic reed differ by branching angles, ratios,
 * growth direction and organs, not by a name the engine would have to
 * recognise; shipping a `"monstera"` preset would be shipping content dressed
 * as capability. What a customer models is theirs. What this record provides is
 * the general parametric law and the deterministic derivation of it.
 *
 * Growth is a state rather than an animation: the complete recipe with its age
 * determines the derived structure, and the same recipe gives the same plant.
 */
export interface IAutoMoviePlantingDomain {
  /** Schema version. */
  version: 1;

  /** Stable identity of this planting recipe. */
  id: string;

  /** All authored lengths, those of the growth too, are measured in metres. */
  units: "meter";

  /**
   * The limbs, their age and the form they are trimmed to, as a model's growth states
   * them. The trimming ends the centre lines and clips neither the thickness of a stem
   * nor an organ. `budget` states the most of its straight sections.
   */
  growth: Omit<IAutoMovieModelShapePattern.IGrowth, "type" | "most" | "fit">;

  /**
   * What the branches bear, such as leaves, blossoms and fruit. A bare structure,
   * such as a winter branch, has none.
   */
  organs: IAutoMoviePlantingOrgan[];

  /** Where the plant can stand; anywhere when absent. */
  footing?: IAutoMoviePlantingFooting;

  /** Hard caps this recipe promises to stay inside. */
  budget: IAutoMoviePlantingLimits;
}
