/**
 * The key of a pass among the seconds of one name. Without a pass it is the name outside every
 * cycle.
 *
 * @param cycle The path of the cycle.
 */
export function passKey(cycle?: string, pass?: number): string {
  return pass === undefined ? "" : `${cycle} ${pass}`;
}
