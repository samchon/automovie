import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeRake } from "../../models/props/tool/AutoMovieArchetypeRake";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sectionedForm } from "../detail-forms/sectionedForm";
import { tinesForm } from "../device-parts/tinesForm";
import { GROUND_TOOL_DRESSES } from "./GROUND_TOOL_DRESSES";
import { RAKE_COMB } from "./RAKE_COMB";
import { RAKE_FORMS } from "./RAKE_FORMS";

type Dimension = AutoMovieArchetypeRake.Dimension;

/** The thinned tines of a rake or the ground blade of a hoe, and the handle in its socket. */
export function detailRake(
  params: AutoMovieArchetypeRake.IParams,
): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  const bladed: boolean = (params.form ?? RAKE_FORMS[params.kind]).head === "blade";
  const width = quantity<Dimension>("width");
  const headSize = quantity<Dimension>("headSize");
  const reach = quantity<Dimension>("reach");
  const thickness = quantity<Dimension>("thickness");
  const bladeHeight = quantity<Dimension>("bladeHeight");
  const across = quantity<Dimension>("handleDiameter");
  const root = scaled<Dimension>(RAKE_COMB.root, headSize);
  const blade = (up: number, wide: number, thick: number) => {
    const middle = sum(scaled(1 - up, reach), scaled(up - 0.5, thickness));
    const [x, z] = [
      (side: 1 | -1) => scaled(0.5 * side * wide, width),
      (side: 1 | -1) => sum(middle, scaled(0.5 * side * thick, thickness)),
    ];
    return {
      y: scaled(up, bladeHeight),
      corners: [[x(-1), z(-1)], [x(1), z(-1)], [x(1), z(1)], [x(-1), z(1)]] as const,
    };
  };
  return [
    {
      part: "tines",
      form: bladed
        // Its corners are worn, and it thins over the last of its height.
        ? sectionedForm<Dimension>([blade(0, 0.94, 0.2), blade(0.05, 1, 0.5), blade(0.15, 1, 1), blade(0.7, 1, 1), blade(1, 0.9, 1)])
        : tinesForm<Dimension>({
            teeth: params.tines ?? RAKE_COMB.tines,
            gap: params.tineGap ?? RAKE_COMB.gap,
            width,
            root,
            end: sum(root, reach),
            thickness,
            tip: 0.45,
          }),
    },
    {
      part: "handle",
      form: GROUND_TOOL_DRESSES.pole<Dimension>({
        size: { x: across, y: difference(quantity("length"), bladed ? bladeHeight : headSize), z: across },
      }),
    },
  ];
}
