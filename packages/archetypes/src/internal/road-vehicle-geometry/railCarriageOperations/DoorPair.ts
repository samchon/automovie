import { DOORS } from "./DOORS";

/** Leader, moving toward +Z, then follower, moving toward −Z. */
export type DoorPair = (typeof DOORS)[keyof typeof DOORS][number];
