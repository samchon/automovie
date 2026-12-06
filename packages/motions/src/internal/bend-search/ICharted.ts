import type { IHumanBendEnclosureInterval } from "../bend-enclosure/IHumanBendEnclosureInterval";

/** An axis's least excess over an enclosed arc. */
export type ICharted = (rig: IHumanBendEnclosureInterval) => number;
