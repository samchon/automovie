import type { IEquineBodyPosePlaced } from "./IEquineBodyPosePlaced";
import type { IEquineBodyPoseFolded } from "./IEquineBodyPoseFolded";

/**
 * One limb's state.
 */
export type EquineBodyPoseLimb = IEquineBodyPosePlaced | IEquineBodyPoseFolded;
