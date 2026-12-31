import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/** Shares of half the mouth between which the ridges beside the philtrum have run out, and its skin lies on the arch of the teeth alone. */
const BESIDE: readonly [from: number, to: number] = [0.32, 0.45];

/**
 * Forward place of the upper lip's border without the groove of the philtrum and its two ridges, which end at the red.
 *
 * The arch of the teeth is a parabola seen from below, through the border on the midline and beside the ridges.
 *
 * @param ahead Forward place of the border at a share of the way from the midline to a corner.
 */
export function archHumanLip(
  ahead: (side: number) => number,
  side: number,
): number {
  const own: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(...BESIDE, side);
  if (own >= 1) return ahead(side);
  const [middle, beside]: [number, number] = [ahead(0), ahead(BESIDE[1])];
  const arch: number = middle +
    (beside -
    middle) * side * side / (BESIDE[1] *
    BESIDE[1]);
  return own > 0 ? arch + own * (ahead(side) - arch) : arch;
}
