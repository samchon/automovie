import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { readHumanFaceStandIn } from "../face-channels/readHumanFaceStandIn";

/**
 * State the face of a pose by the channels that this face has.
 *
 * A channel that it lacks plays on its neighbours, over what they show themselves. The value of
 * one that has no neighbours stays, so that a check can name it. Of two values for one channel
 * the last counts, whether the face has the channel or not.
 *
 * @param has Whether the rig has a coordinate.
 * @param past Takes each value outside 0 to 1 that is added up, with the one that counts for it.
 */
export function spreadHumanFaceChannels(
  values: readonly IAutoMovieRigPose.IValue[],
  has: (coordinate: IAutoMovieRigCoordinate) => boolean,
  past?: (channel: string, value: number, taken: number) => void,
): readonly IAutoMovieRigPose.IValue[] {
  const kept: IAutoMovieRigPose.IValue[] = [];
  const lacked: Map<string, number> = new Map();
  for (const one of values) {
    const { coordinate, value } = one;
    const others = coordinate.axis === undefined && !has(coordinate)
      ? readHumanFaceStandIn(coordinate.of)
      : undefined;
    if (others?.length) lacked.set(coordinate.of, value);
    else kept.push(one);
  }
  if (lacked.size === 0) return values;
  const shares: Map<string, number> = new Map();
  for (const [channel, value] of lacked) {
    const weight: number = weigh(channel, value);
    for (const [other, share] of readHumanFaceStandIn(channel)!)
      shares.set(other, (shares.get(other) ?? 0) + share * weight);
  }
  // Of two values for one channel the last counts, so the sum goes behind what it holds.
  for (const [of, share] of shares) {
    const own: number = kept.filter(({ coordinate }) =>
      coordinate.of === of && coordinate.axis === undefined).at(-1)?.value ?? 0;
    kept.push({
      coordinate: { of },
      value: Math.min(1, weigh(of, own) + share),
    });
  }
  return kept;

  function weigh(channel: string, value: number): number {
    const taken: number = Math.min(1, Math.max(0, value));
    if (taken !== value) past?.(channel, value, taken);
    return taken;
  }
}
