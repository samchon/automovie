import type { IPartSolid } from "./IPartSolid";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";
import { plus } from "./plus";
import { times } from "./times";

/** The corners of an eight-sided wire on a circle of radius 1, out from the axis and along it. */
const SECTION = [
  [1, 0],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, 1],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
] as const;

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
      profile: SECTION.map(([out, along]) => ({
        x: plus(radius, times(out, wire)),
        y: times(along, wire),
      })),
      ...(arc === undefined ? {} : { arc }),
    },
  };
}
