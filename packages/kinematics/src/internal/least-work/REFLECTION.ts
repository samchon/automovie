import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The half turn about the first axis of the world. Its opposite is the mirror that turns
 * space over before a motion of space is applied, so that motion stays a rigid one.
 */
export const REFLECTION: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };
