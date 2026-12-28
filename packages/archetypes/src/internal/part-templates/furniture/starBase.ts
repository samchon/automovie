import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";

/**
 * A steel column on equal spokes, the first toward `+Z`, each of which ends over a caster.
 *
 * @param spokes How many spokes stand round the column.
 * @param size The reach of the base, the height at which the spokes start, the diameters of the
 *   column, a spoke and a caster, the width of a caster and the wall of the tubes, metres.
 * @param top Height of the upper end of the column, metres.
 */
export function starBase(
  spokes: number,
  size: Readonly<
    Record<"base" | "hub" | "column" | "spoke" | "caster" | "casterWidth" | "tube", PartMeasure>
  >,
  top: PartMeasure,
): Readonly<Record<string, IPartSolid>> {
  const { base, hub, caster, casterWidth, tube } = size;
  const column: PartMeasure = times(0.5, size.column);
  const spoke: PartMeasure = times(0.5, size.spoke);
  const solids: Record<string, IPartSolid> = {
    column: tubeSolid(
      "steel",
      [column, minus(column, tube)],
      minus(top, hub),
      [0, hub, 0],
      heft(1.5),
    ),
  };
  for (let index = 0; index < spokes; ++index) {
    const bearing: number = (360 * index) / spokes;
    const part = (way: "sin" | "cos", length: PartMeasure): PartMeasure => ({
      operator: "*",
      left: length,
      right: { function: way, of: bearing },
    });
    const half: PartMeasure = times(0.5, casterWidth);
    const x: PartMeasure = part("sin", base);
    const z: PartMeasure = part("cos", base);
    solids[`spoke${index}`] = barSolid(
      "steel",
      [spoke, minus(spoke, tube)],
      [x, caster, z],
      [0, hub, 0],
      heft(0.6),
    );
    solids[`caster${index}`] = tubeSolid(
      "nylon",
      [times(0.5, caster), 0],
      casterWidth,
      [minus(x, part("cos", half)), times(0.5, caster), plus(z, part("sin", half))],
      { turn: turning("y", bearing, facing("+x")), ...heft(0.1) },
    );
  }
  return solids;
}
