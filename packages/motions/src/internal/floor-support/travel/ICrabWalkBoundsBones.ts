import type { IAutoMovieBone } from "@automovie/interface";

/**
 * What the arch reads of a body: its trunk bones' constraints.
 */
export interface ICrabWalkBoundsBones {
  /**
   * The rig's bones by name.
   */
  bones: readonly (Pick<IAutoMovieBone, "constraint"> | undefined)[];
}
