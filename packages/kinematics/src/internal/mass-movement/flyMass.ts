/**
 * Move a mass along one axis under a force that is known over time alone.
 *
 * @param acceleration Force by mass, from the lowest order up.
 * @returns Its place since the begin, exactly, from the lowest order up.
 */
export function flyMass(
  place: number,
  speed: number,
  acceleration: readonly number[],
): number[] {
  return [
    place,
    speed,
    ...acceleration.map((one, order) => one / ((order + 1) * (order + 2))),
  ];
}
