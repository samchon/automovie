import { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * What one action's clip carries after its region mask, cached by action only
 * while that actor's overlap pairs are compared.
 */
export interface ICarriedContent {
  /**
   * Bones authored by at least one key and retained by the action's region.
   */
  bones: Set<AutoMovieHumanoidBone>;

  /**
   * Whether a face-region key authors an expression.
   */
  expression: boolean;

  /**
   * Whether the action's key and layering policy retain a pose root.
   */
  root: boolean;
}
