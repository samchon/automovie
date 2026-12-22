import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * What one instant of a hold asks of the hand's attitude on the prop.
 *
 * It reads 3 where the hand is fully at ease and -1 where it is half a turn away
 * from that, and follows any one turn of the hand as `A cos + B sin + C`.
 *
 * @param rotation The rotation of the grip socket in the prop's frame.
 */
export type GripKey = (rotation: IAutoMovieQuaternion) => number;
