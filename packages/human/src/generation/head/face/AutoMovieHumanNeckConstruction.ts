import type {
  IAutoMovieHumanNeckConstruction,
  IAutoMovieHumanNeckSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNeckConstructionDefine } from "../../../internal/neck/neck-construction/humanNeckConstructionDefine";
import { humanNeckConstructionGenerate } from "../../../internal/neck/neck-construction/humanNeckConstructionGenerate";

/**
 * The old trunk's temporary neck chain from the actual composed head source.
 * Its internal overlap interval is not an anatomical tape. The public source
 * owner supplies value and parameter jets for each retained interior knot and
 * both boundaries. The same parameter and shared-jet interpolator retain each
 * cubic/quintic span in real arithmetic; binary64 agreement is tested. Open
 * ends and the old trunk's phase resolution differ. The actual axis is borrowed
 * unchanged. The alias head belongs to that trunk consumer, not a second
 * anatomical head or a production-tree view.
 */
export namespace AutoMovieHumanNeckConstruction {
  /**
   * Evaluate the mass's neck interval for the remaining old trunk.
   *
   * @param mass The exact canonical shoulder-fullness mass composed for the
   *   production head.
   * @param placement Existing internal overlap mean, named C7 height and phase
   *   resolution; its harmonic rows do not supply this skin.
   * @returns Original interval and complete engine result. A changed interval
   *   is not claimed identical to the old nonplanar harmonic chain or to the
   *   whole mass's final coefficient interpolation between sections.
   */
  export function generate(
    mass: IAutoMovieViewPart,
    placement: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieHumanNeckConstruction.IOutput {
    return humanNeckConstructionGenerate(mass, placement);
  }

  /**
   * Restrict the actual lower material before any loft, retaining its
   * parameter, all interior knots and both available scalar jets.
   */
  export function define(
    mass: IAutoMovieViewPart,
    placement: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieViewPart {
    return humanNeckConstructionDefine(mass, placement);
  }
}
