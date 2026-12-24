import type { IAutoMoviePlantingDomain } from "./IAutoMoviePlantingDomain";

/** Typed planting growth recipe submitted for semantic admission. */
export namespace IAutoMovieValidatePlantingDomain {
  /**
   * Recipe for checking the growth's fields, the organs and the emission budgets.
   * validatePlantingDomain checks version/metre units and the growth before comparing
   * plantingBudget's untrimmed population estimates to declared caps. It reports
   * violations without changing the recipe or emitting a plant; violations can retain
   * authored values.
   *
   * Typed containers must already exist or property access can throw. Finite
   * scalar admission does not prove finite derived geometry. This request
   * owns no animation clock or growth history: `growth.age` is the recipe's
   * supplied dimensionless state. The form a growth is trimmed to is built, and told
   * where it cannot be, as the plant grows.
   */
  export interface IProps {
    /**
     * Structurally present recipe to inspect, including its own branch/organ
     * caps; it remains unchanged even when rejected.
     */
    domain: IAutoMoviePlantingDomain;
  }
}
