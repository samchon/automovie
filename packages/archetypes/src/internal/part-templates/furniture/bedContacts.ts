import type { IPartContact } from "../mechanism/IPartContact";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { padContact } from "../mechanism/padContact";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";

/**
 * The sleeping surface of a mattress and the seats on its two long edges.
 *
 * @param width Its width across the bed, metres.
 * @param length Its length along the bed, metres.
 * @param height Height of its top, metres.
 */
export function bedContacts(
  width: PartMeasure,
  length: PartMeasure,
  height: PartMeasure,
): Readonly<Record<"top" | "leftSide" | "rightSide", IPartContact>> {
  const half: PartMeasure = times(0.5, width);
  return {
    top: padContact([width, length], [0, height, 0], facing("+y")),
    leftSide: seatContact([length, half], [half, height, 0], facing("+y", "-z")),
    rightSide: seatContact([length, half], [times(-1, half), height, 0], facing("+y", "+z")),
  };
}
