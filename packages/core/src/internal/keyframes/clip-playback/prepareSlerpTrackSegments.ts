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
  let left: number[] = key(0);
  for (let lo: number = 0; lo < last; ++lo) {
    const right: number[] = key(lo + 1);
    segments[lo] = prepareSlerpChannelValues(left, right);
    left = right;
  }
  return (u: number, lo: number): number[] => segments[lo]!(u);
}
