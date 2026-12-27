import type { IPartContact } from "./IPartContact";
import type { IPartSolid } from "./IPartSolid";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { facing } from "./facing";
import { gripContact } from "./gripContact";
import { minus } from "./minus";
import { plus } from "./plus";
import { times } from "./times";
import { tubeSolid } from "./tubeSolid";

/**
 * A straight bar on two feet on the front face of a door or a drawer.
 *
 * @param on The point of the face behind the middle of the bar.
 * @param along The axis of the model along which the bar runs.
 * @param size Its length, its diameter and the clear room behind it, metres.
 */
export function barPull(
  material: IPartSolid["material"],
  on: PartPoint,
  along: "x" | "y",
  size: Readonly<{ length: PartMeasure; diameter: PartMeasure; clearance: PartMeasure }>,
  options: Pick<IPartSolid, "weight"> = {},
): Readonly<{ solids: Readonly<Record<string, IPartSolid>>; site: IPartContact }> {
  const [x, y, z] = on;
  const radius: PartMeasure = times(0.5, size.diameter);
  const stand: PartMeasure = plus(size.clearance, radius);
  const out: PartMeasure = plus(z, stand);
  const shifted = (shift: PartMeasure, depth: PartMeasure): PartPoint =>
    along === "x" ? [plus(x, shift), y, depth] : [x, plus(y, shift), depth];
  const inset: PartMeasure = times(0.5, minus(size.length, size.diameter));
  const round = [radius, 0] as const;
  return {
    solids: {
      pull: tubeSolid(material, round, size.length, shifted(times(-0.5, size.length), out), {
        turn: facing(along === "x" ? "+x" : "+y"),
        ...options,
      }),
      pullFoot1: tubeSolid(material, round, stand, shifted(times(-1, inset), z), {
        turn: facing("+z"),
        ...options,
      }),
      pullFoot2: tubeSolid(material, round, stand, shifted(inset, z), {
        turn: facing("+z"),
        ...options,
      }),
    },
    site: gripContact(size.length, radius, [x, y, out], facing("+z", along === "x" ? "+x" : "+y")),
  };
}
