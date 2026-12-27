import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigChannel,
} from "@automovie/interface";

/**
 * What the rig states of a channel, or `undefined` for a coordinate of a joint.
 *
 * The channels stand behind all joints, in the order in which the rig lists them.
 */
export function channelOf(
  { rig: { channels }, coordinates }: IAutoMovieResolvedRig,
  coordinate: number,
): IAutoMovieRigChannel | undefined {
  return channels?.[coordinate - (coordinates.length - channels.length)];
}
