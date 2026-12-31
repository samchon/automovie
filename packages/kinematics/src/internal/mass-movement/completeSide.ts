import { readsMass } from "../least-work/readsMass";
import type { IMovementSource } from "./IMovementSource";
import type { IRelationSide } from "./IRelationSide";
import { weighedBodies } from "./weighedBodies";

/**
 * Add to a side that lies on a common mass what that mass carries during the phase.
 *
 * A mass names some bodies and moves with all that they carry, so a side that lists the named ones alone would rest
 * while its load moves. Any other side is answered as it is.
 */
export function completeSide(
  source: IMovementSource,
  side: IRelationSide,
): IRelationSide {
  const { frame } = side;
  if (!readsMass(frame)) return side;
  const bodies: Set<number> = new Set(side.bodies);
  const weighed: readonly number[] = weighedBodies(source, [frame], bodies);
  return { ...side, bodies: [...bodies], weighed };
}
