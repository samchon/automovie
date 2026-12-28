import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import { facing } from "./facing";
import { ledgeContact } from "./ledgeContact";
import { times } from "./times";

/**
 * The four places near the corners of a piece of furniture by which people lift it from below.
 *
 * @param x How far each hand is from the middle across, metres.
 * @param z How far each hand is from the middle of the depth, metres.
 * @param y Height of the middle of what the fingers close round, metres.
 * @param thickness What they close round, metres.
 * @param along The way of the edge: `z` on a side, `x` on the front and the rear.
 * @param length How much of the edge is free about each hand, metres.
 */
export function cornerGrips(
  x: PartMeasure,
  z: PartMeasure,
  y: PartMeasure,
  thickness: PartMeasure,
  along: "x" | "z",
  length: PartMeasure,
): Readonly<Record<string, IPartContact>> {
  return Object.fromEntries(
    (
      [
        ["frontLeftGrip", 1, 1],
        ["frontRightGrip", -1, 1],
        ["rearLeftGrip", 1, -1],
        ["rearRightGrip", -1, -1],
      ] as const
    ).map(([name, side, end]) => [
      name,
      ledgeContact(
        length,
        thickness,
        [times(side, x), y, times(end, z)],
        facing("-y", along === "x" ? "+x" : "+z"),
      ),
    ]),
  );
}
