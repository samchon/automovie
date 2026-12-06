import type { IAtmScreen } from "./IAtmScreen";

/**
 * An ATM's 15 in touchscreen, from NCR's guide: its height from the base and
 * depth from the shelf's front, millimetres (pp. 14-15), on the keypad's centre
 * line as drawn, and its 381 mm diagonal. The depth is the source value of the
 * screen's recess; the model draws the screen on the cabinet's front face
 * instead.
 */
export const ATM_SCREEN: Readonly<IAtmScreen> = {
  height: 1126,
  depth: 244,
  size: 381,
};
