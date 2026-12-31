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
  let kept: IAutoMovieRigPose.IValue[] | undefined;
  let lacked: Map<string, {
    readonly value: number;
    readonly others: NonNullable<ReturnType<typeof readHumanFaceStandIn>>;
  }> | undefined;
  for (let i = 0; i < values.length; ++i) {
    const one = values[i]!;
    const { coordinate } = one;
    if (coordinate.axis === undefined && !has(coordinate)) {
      const { of } = coordinate;
      const others = readHumanFaceStandIn(of);
      if (others?.length) {
        kept ??= values.slice(0, i);
        lacked ??= new Map();
        lacked.set(of, { value: one.value, others });
        continue;
      }
    }
    kept?.push(one);
  }
  if (!kept || !lacked) return values;
  const shares: Map<string, number> = new Map();
  for (const [channel, { value, others }] of lacked) {
    const weight: number = weigh(channel, value);
    for (const [other, share] of others)
      shares.set(other, (shares.get(other) ?? 0) + share * weight);
  }
  // Only the last direct entry naming each destination takes part in its sum.
  const direct: Map<string, IAutoMovieRigPose.IValue> = new Map();
  for (const one of kept) {
    const { of, axis } = one.coordinate;
    if (axis === undefined && shares.has(of)) direct.set(of, one);
  }
  for (const [of, share] of shares) {
    const own: number = direct.get(of)?.value ?? 0;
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
