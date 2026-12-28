import type { IPartContact } from "../mechanism/IPartContact";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { padContact } from "../mechanism/padContact";
import { times } from "../mechanism/times";

/**
 * The whole front of a standing cabinet about the origin and its side on `+X`, which a person
 * leans on or pushes.
 */
export function serviceSides(
  width: PartMeasure,
  height: PartMeasure,
  depth: PartMeasure,
): Readonly<Record<"front" | "side", IPartContact>> {
  const up: PartMeasure = times(0.5, height);
  return {
    front: padContact([width, height], [0, up, times(0.5, depth)], facing("+z")),
    side: padContact([depth, height], [times(0.5, width), up, 0], facing("+x", "-z")),
  };
}
