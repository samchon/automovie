import type { IHumanMouthPreparationOptions } from "../../head/mouth-construction/IHumanMouthPreparationOptions";

/**
 * Realization chord and display-grid profile for dental arches and tongue
 * pieces under a fixed-topology master LOD.
 */
export interface IHumanMasterLodMouthProfile extends IHumanMouthPreparationOptions {
  /** Surface chord tolerance for mouth arch and tongue realization, metres. */
  readonly chord: number;
}
