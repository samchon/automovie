import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { sectionGirth } from "../garment-pattern/sectionGirth";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";

/**
 * The figures the points of both faces read.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/umbra/src/base.mjs`:
 *   the figures, by the lines that the steps name. A depth is measured down its
 *   sheet.
 */
export function briefsFigures(
  measures: Underwear.IMeasures,
  cut: Underwear.IBriefsCut,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { split, back } = UMBRA_BLOCK;
  const { width, height, rise, gusset } = cut;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  return [
    { id: "measures.waist", value: sectionGirth(measures.waist) },
    { id: "measures.hips", value: sectionGirth(measures.hips) },
    { id: "measures.seat", value: sectionGirth(measures.seat) },
    { id: "crossSeam", value: crossSeam },
    // 97-98.
    { id: "middle", value: { type: "product", values: [height, crossSeam, 0.5] } },
    // 79-92 and 127-136.
    { id: "seat", value: { type: "product", values: ["measures.seat", 0.25, width] } },
    { id: "hips", value: { type: "product", values: ["measures.hips", 0.25, width] } },
    { id: "leg", value: { type: "product", values: [waistToSeat, height] } },
    {
      id: "band",
      value: {
        type: "product", values: [
          {
            type: "sum", values: [
              waistToSeat,
              {
                type: "product", values: [
                  -1,
                  { type: "sum", values: [waistToSeat, { type: "product", values: [-1, waistToHips] }] },
                  rise,
                ],
              },
            ],
          },
          height,
        ],
      },
    },
    {
      id: "width",
      value: {
        type: "sum", values: [
          "seat",
          { type: "product", values: [{ type: "sum", values: ["hips", { type: "product", values: [-1, "seat"] }] }, rise] },
        ],
      },
    },
    // 103-113.
    { id: "narrow", value: { type: "product", values: [crossSeamFront, height] } },
    {
      id: "gussetHalf",
      value: { type: "product", values: [crossSeam, 0.5, gusset, width] },
    },
    // 157-161.
    {
      id: "splitDepth",
      value: {
        type: "sum", values: [
          "narrow",
          {
            type: "product", values: [
              {
                type: "sum", values: [
                  { type: "product", values: [2, "middle"] },
                  { type: "product", values: [-1, "leg"] },
                  { type: "product", values: [-1, "narrow"] },
                ],
              },
              split,
            ],
          },
        ],
      },
    },
    // The back's levels, from the far end of the sheet.
    {
      id: "backBand",
      value: { type: "sum", values: [{ type: "product", values: [2, "middle"] }, { type: "product", values: [-1, "band"] }] },
    },
    {
      id: "backLeg",
      value: { type: "sum", values: [{ type: "product", values: [2, "middle"] }, { type: "product", values: [-1, "leg"] }] },
    },
    // 295-298.
    {
      id: "full",
      value: {
        type: "sum", values: [
          "middle",
          {
            type: "product", values: [
              { type: "sum", values: ["middle", { type: "product", values: [-1, "leg"] }] },
              back.full.y,
            ],
          },
        ],
      },
    },
  ];
}
