import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { boxSolid } from "../mechanism/boxSolid";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";

/**
 * A cushioned seat on a base, facing `+Z`.
 *
 * @param size Metres: its width and depth, the height of its top over the floor, that of its back
 *   over the top, the thickness of the cushion and of the back, and the width and depth of the base.
 * @param at The middle of the top front edge.
 */
export function cabinSeat(
  size: Readonly<{
    width: number;
    depth: number;
    height: number;
    back: number;
    cushion: number;
    backThickness: number;
    base: Readonly<{ width: number; depth: number }>;
  }>,
  at: PartPoint,
): Readonly<{
  solids: Readonly<Record<"Cushion" | "Base" | "Back", IPartSolid>>;
  site: IPartContact;
}> {
  const { width, depth, height, back, cushion, backThickness, base } = size;
  const [x, top, front] = at;
  const middle: PartMeasure = minus(front, 0.5 * depth);
  return {
    solids: {
      Cushion: boxSolid(
        "polyurethaneFoam",
        [width, cushion, depth],
        [x, minus(top, 0.5 * cushion), middle],
        heft(6),
      ),
      Base: boxSolid(
        "aluminium",
        [base.width, height - cushion, base.depth],
        [x, minus(top, 0.5 * (height + cushion)), middle],
        heft(4),
      ),
      Back: boxSolid(
        "polyurethaneFoam",
        [width, back + cushion, backThickness],
        [x, plus(top, 0.5 * (back - cushion)), minus(front, depth + 0.5 * backThickness)],
        heft(5),
      ),
    },
    site: seatContact([width, depth], at),
  };
}
