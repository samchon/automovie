import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { ISkirtDraft } from "./ISkirtDraft";
import type { ISkirtQuarter } from "./ISkirtQuarter";
import { skirtBlock } from "./skirtBlock";

/**
 * The figures of one quarter of a skirt. Each is named `<face>.<side>.<figure>`:
 *
 * - `centre`: the dart's middle along the waist from the centre line.
 * - `excess`: what the hip has over the waist, negative where the waist is wider.
 * - `run`: what the side seam runs in from the hip to the waist.
 * - `intake`: the cloth the dart takes up, zero where the side seam takes all.
 * - `depth`: the distance of the dart's apex from this waist.
 * - `low`: the quarter's width of the hem.
 * - `tilt`: how far the hem stands lower at this side.
 *
 * They read `hipDrop`, `girth`, `<face>.rise` and the quarter's own arcs
 * `hipArc` and `waistArc`, which `declareSkirt` states before them.
 *
 * @reference maria-korosteleva/GarmentCode `d449629979` (MIT), `assets/garment_programs/skirt_paneled.py`,
 *   `FittedSkirtPanel`: the figures, by the lines that the steps name.
 */
export function skirtTop(
  draft: ISkirtDraft,
  quarter: ISkirtQuarter,
  face: "front" | "back",
  side: "left" | "right",
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { inclination, flare, lowAngle } = draft;
  const id = (name: string): string => `${face}.${side}.${name}`;
  return [
    { id: id("centre"), value: quarter.centre },
    // 118, 128-133 and 243-245, the hip's depth taken with the back's rise.
    {
      id: id("excess"),
      value: { type: "sum", values: [id("hipArc"), { type: "product", values: [-1, id("waistArc")] }] },
    },
    {
      id: id("lean"),
      value: {
        type: "product", values: [{ type: "tan", degrees: inclination }, "hipDrop", face === "front" ? 1 : skirtBlock(draft).back],
      },
    },
    { id: id("run"), value: { type: "least", values: [id("lean"), id("excess")] } },
    {
      id: id("intake"),
      value: { type: "sum", values: [id("excess"), { type: "product", values: [-1, id("run")] }] },
    },
    // 124-125, the caller stating the depth under the front's waist.
    { id: id("depth"), value: { type: "sum", values: [quarter.depth, `${face}.rise`] } },
    // 120, the body's girth shared among the four quarters.
    {
      id: id("low"),
      value: {
        type: "sum", values: [id("hipArc"), { type: "product", values: ["girth", { type: "sum", values: [flare, -1] }, 0.25] }],
      },
    },
    // 136, the left side lower by what the right side is higher.
    { id: id("tilt"), value: { type: "product", values: [{ type: "tan", degrees: lowAngle }, id("low")] } },
  ];
}
