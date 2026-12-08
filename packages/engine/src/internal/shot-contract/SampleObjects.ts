/**
 * Read the shot's object-motion channels a prepared subject group requested,
 * at one time: the returned lookup gives the value of the channel at a
 * sequence place, or `undefined` before its first track or for a place the
 * group did not request.
 */
export type SampleObjects = (
  t: number,
) => (place: number) => number[] | undefined;
