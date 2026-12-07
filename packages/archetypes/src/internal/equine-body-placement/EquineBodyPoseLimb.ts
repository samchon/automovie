import type { IEquineBodyPoseFolded } from "./IEquineBodyPoseFolded";
import type { IEquineBodyPosePlaced } from "./IEquineBodyPosePlaced";

/**
 * One limb's state.
 */
export type EquineBodyPoseLimb = IEquineBodyPosePlaced | IEquineBodyPoseFolded;
