import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { barSolid } from "../mechanism/barSolid";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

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
  const half = times(0.5, casterWidth);
  const radius = times(0.5, caster);
  const course = { shape: { type: "circle" }, count: spokes, least: 0, first: 0 } as const;
  return {
    column: tubeSolid(
      "steel",
      [column, minus(column, tube)],
      minus(top, hub),
      [0, hub, 0],
      heft(1.5),
    ),
    spoke: {
      ...barSolid("steel", [spoke, minus(spoke, tube)], [0, caster, base], [0, hub, 0], heft(0.6)),
      course,
    },
    caster: {
      ...barSolid("nylon", [radius, 0], [times(-1, half), radius, base], [half, radius, base], heft(0.1)),
      course,
    },
  };
}
