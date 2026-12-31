import type { IHumanSkinSketch } from "../IHumanSkinSketch";

/** Original column addresses of an edited passage at the measured basal bearings. */
export interface IHumanNostrilSketch extends IHumanSkinSketch {
  readonly basalColumns?: readonly number[];
}
