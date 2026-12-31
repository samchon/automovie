import type { IPartSolid } from "./IPartSolid";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A bent wire or bar, as in a hook, a ring or a bow.
 *
 * @param radius From the middle of the bend to that of the wire, metres.
 * @param wire The radius of the wire, metres.
 * @param at The middle of the bend.
 * @param turn Turns `+Y` into the axis of the bend.
 * @param arc The part that it covers, degrees from its own `+X` toward its own `+Z`. Absent, a
 *   whole ring.
 */
export function wireArc(
  material: IPartSolid["material"],
  radius: PartMeasure,
  wire: PartMeasure,
  at: PartPoint,
  turn: PartTurn,
  arc?: Readonly<{ from: number; to: number }>,
  options: Pick<IPartSolid, "weight"> = {},
): IPartSolid {
  return {
    ...options,
    material,
    at,
    turn,
    shape: {
      type: "ring",
      profile: [
        { center: { x: radius, y: 0 }, radii: { x: wire, y: wire }, from: 0, to: 360, segments: 8 },
      ],
      ...(arc === undefined ? {} : { arc }),
    },
  };
}
