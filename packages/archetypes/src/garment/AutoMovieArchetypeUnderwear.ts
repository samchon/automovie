import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import type { IUnderwearShell } from "../internal/underwear/IUnderwearShell";
import { offsetUnderwear } from "../internal/underwear/offsetUnderwear";
import { prepareUnderwear } from "../internal/underwear/prepareUnderwear";

/** Stretch garments attached to a neutral skin by vertex and edge anchors. */
export namespace AutoMovieArchetypeUnderwear {
  /** One indexed garment with its own positions, linear colours and skin binding. */
  export type IShell = IUnderwearShell;

  /**
   * Cut the requested layers in the neutral frame, initially 2 mm above the skin.
   *
   * @param wearer Indexed surface and joint landmarks in model metres.
   * @param choices Lower and upper cuts and their shared sRGB colour.
   * @returns Lower then upper garment, omitting each unrequested layer.
   * @throws Error on invalid input or an empty requested region.
   */
  export function prepare(
    wearer: IAutoMovieGarmentWearer,
    choices: IAutoMovieHumanUnderwear,
  ): IShell[] {
    return prepareUnderwear(wearer, choices);
  }

  /**
   * Apply the 2 mm clearance in place after posing the skin.
   *
   * @param shell First replace all positions with the current unoffset skin
   *   points interpolated from sources to partners by blends. Calling twice
   *   without updating the positions would apply clearance twice.
   * @param scratch Optional reusable normal storage, at least as many entries
   *   as the position array. The operation overwrites the used prefix.
   * @throws Error for insufficient storage or nonfinite geometry.
   */
  export function offset(shell: IShell, scratch?: Float64Array): void {
    offsetUnderwear(shell, scratch);
  }
}
