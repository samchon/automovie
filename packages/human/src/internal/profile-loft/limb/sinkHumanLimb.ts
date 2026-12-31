import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";

import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Cosines between which an end that dives at its sides alone begins to dive and does so wholly.
 * The skin on the median, as broad as the floor between the thighs, stays.
 */
const SIDES: readonly [number, number] = [0.15, 0.6];

/** How deep the end of a tube lies under the common skin, in millimetres. */
export function sinkHumanLimb(
  tube: Pick<IHumanLimbTube, "reach" | "girdle" | "tipGirdle">,
  place: number, direction: number,
): number {
  const { reach } = tube;
  const { root, tip } = reach;
  const before: number = place < root ? (root - place) / (root - reach.from) : 0;
  const after: number = tip === undefined
    ? 0
    : Math.max(0, (place - tip) / (reach.to - tip));
  // The exposed section has no dive. Only a root dive needs the
  // direction, even when the other end has a depth of its own.
  if (before === 0) return after === 0
    ? 0
    : (reach.tipDepth ?? reach.depth) * (tube.tipGirdle ?? tube.girdle) * after * after;
  const { depth } = reach;
  const { girdle } = tube;
  const share: number = reach.sides
    ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(
        ...SIDES,
        Math.abs(AutoMovieGeometryMath.cos(direction * Math.PI / 180)),
      )
    : 1;
  const start = depth * girdle * share * before * before;
  return after === 0 ? start : start + (reach.tipDepth ?? depth) * (tube.tipGirdle ?? girdle) * after * after;
}
