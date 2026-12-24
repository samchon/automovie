import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { readHumanFaceStandIn } from "../face-channels/readHumanFaceStandIn";

/**
 * State the face of a pose by the channels that this face has.
 *
 * A channel that it lacks plays on its neighbours, over what they show themselves. The value of
 * one that has no neighbours stays, so that a check can name it.
 *
 * @param has Whether the rig has a coordinate.
 */
export function spreadHumanFaceChannels(
  values: readonly IAutoMovieRigPose.IValue[],
  has: (coordinate: IAutoMovieRigCoordinate) => boolean,
): readonly IAutoMovieRigPose.IValue[] {
  const kept: IAutoMovieRigPose.IValue[] = [];
  const shares: Map<string, number> = new Map();
  for (const one of values) {
    const { coordinate, value } = one;
    const others = coordinate.axis === undefined && !has(coordinate)
      ? readHumanFaceStandIn(coordinate.of)
      : undefined;
    if (!others?.length) {
      kept.push(one);
      continue;
    }
    const weight: number = Math.min(1, Math.max(0, value));
    for (const [other, share] of others)
      shares.set(other, (shares.get(other) ?? 0) + share * weight);
  }
  if (shares.size === 0) return values;
  // Of two values for one channel the last counts, so the sum goes behind what it holds.
  for (const [of, share] of shares) {
    const own: number = kept.filter(({ coordinate }) =>
      coordinate.of === of && coordinate.axis === undefined).at(-1)?.value ?? 0;
    kept.push({ coordinate: { of }, value: Math.min(1, Math.max(0, own) + share) });
  }
  return kept;
}
