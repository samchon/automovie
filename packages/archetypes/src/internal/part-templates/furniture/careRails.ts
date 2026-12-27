import type { IPartMember } from "../mechanism/IPartMember";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { ledgeContact } from "../mechanism/ledgeContact";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * The two raised siderails of a care bed, each of which slides down by its rise.
 *
 * Their catches are `leftRailRelease` and `rightRailRelease`.
 *
 * @param size The width, the length and the thickness of the mattress, the height of the litter
 *   under it, the rise of a rail over it and the thickness of a rail, metres.
 */
export function careRails(
  size: Readonly<
    Record<"width" | "length" | "thickness" | "litter" | "rise" | "panel", PartMeasure>
  >,
): Readonly<Record<"leftRailDrop" | "rightRailDrop", IPartMember>> {
  const inner: PartMeasure = times(0.5, size.width);
  const outer: PartMeasure = plus(inner, size.panel);
  const z: PartMeasure = times(0.5, size.length);
  const top: PartMeasure = plus(size.litter, size.thickness, size.rise);
  const rail = (side: "left" | "right", sign: 1 | -1): IPartMember => ({
    on: "lift",
    joint: {
      type: "slide",
      at: [times(sign, inner), size.litter, 0],
      turn: facing("-y", "+z"),
      range: [0, size.rise],
    },
    solids: {
      rail: blockSolid(
        "polypropylene",
        [sign === 1 ? inner : times(-1, outer), size.litter, times(-1, z)],
        [sign === 1 ? outer : times(-1, inner), top, z],
        heft(6),
      ),
    },
    sites: {
      [`${side}RailGrip`]: ledgeContact(
        size.length,
        size.panel,
        [times(sign, plus(inner, times(0.5, size.panel))), minus(top, times(0.5, size.panel)), 0],
        facing(sign === 1 ? "+x" : "-x", "+z"),
      ),
    },
  });
  return { leftRailDrop: rail("left", 1), rightRailDrop: rail("right", -1) };
}
