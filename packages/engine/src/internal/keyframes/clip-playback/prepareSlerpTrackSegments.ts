import { prepareSlerpChannelValues } from "../../animation-channels/prepareSlerpChannelValues";

/**
 * Prepare one shortest-arc slerp per segment of a LINEAR rotation track whose
 * keys `key` reads, last key at `last`, read at segment `lo`'s `u`.
 */
export function prepareSlerpTrackSegments(
  key: (index: number) => number[],
  last: number,
): (u: number, lo: number) => number[] {
  const segments: ((u: number) => number[])[] = new Array(last);
  for (let lo: number = 0; lo < last; ++lo)
    segments[lo] = prepareSlerpChannelValues(key(lo), key(lo + 1));
  return (u: number, lo: number): number[] => segments[lo]!(u);
}
