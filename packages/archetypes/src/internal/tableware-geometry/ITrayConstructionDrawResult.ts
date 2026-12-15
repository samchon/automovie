import type { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";
import type { TrayConstructionBuilder } from "./TrayConstructionBuilder";

/**
 * What draw prepares for its caller.
 */
export interface ITrayConstructionDrawResult<
  Id extends AutoMovieArchetypeTray.Affordance,
> {
  /**
   * The prepared `builder` this call returns.
   */
  builder: TrayConstructionBuilder<Id | "inside">;

  /**
   * The prepared `d` this call returns.
   */
  d: Record<AutoMovieArchetypeTray.Dimension, number>;
}
