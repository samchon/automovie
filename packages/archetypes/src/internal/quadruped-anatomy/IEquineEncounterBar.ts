import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";

/**
 * A bar's ends and section.
 */
export interface IEquineEncounterBar {
  /**
   * Its start.
   */
  from: IAutoMovieVector3;

  /**
   * Its end.
   */
  to: IAutoMovieVector3;

  /**
   * Its section; a round bar's semi-axes are both its radius.
   */
  section: IQuadrupedBarrelSection;

  /**
   * Its unit lateral direction, model space.
   */
  lateral: IAutoMovieVector3;
}
