import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";

/**
 * The figures the points of both faces read, by `designs/umbra/src/base.mjs` of
 * freesewing/freesewing `8a8de5a271` (MIT), whose lines the steps name. A depth
 * is measured down the source's sheet.
 */
export function briefsFigures(
  measures: Underwear.IMeasures,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { scale, rise, gusset, split, back } = UMBRA_BLOCK;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  return [
    { id: "crossSeam", value: crossSeam },
    // 97-98.
    { id: "middle", value: { product: [scale.y, crossSeam, 0.5] } },
    // 79-92 and 127-136.
    { id: "seat", value: { product: [measures.seat, 0.25, scale.x] } },
    { id: "hips", value: { product: [measures.hips, 0.25, scale.x] } },
    { id: "leg", value: { product: [waistToSeat, scale.y] } },
    {
      id: "band",
      value: {
        product: [
          {
            sum: [
              waistToSeat,
              {
                product: [
                  -1,
                  { sum: [waistToSeat, { product: [-1, waistToHips] }] },
                  rise,
                ],
              },
            ],
          },
          scale.y,
        ],
      },
    },
    {
      id: "width",
      value: {
        sum: [
          "seat",
          { product: [{ sum: ["hips", { product: [-1, "seat"] }] }, rise] },
        ],
      },
    },
    // 103-113.
    { id: "narrow", value: { product: [crossSeamFront, scale.y] } },
    {
      id: "gussetHalf",
      value: { product: [crossSeam, 0.5, gusset, scale.x] },
    },
    // 157-161.
    {
      id: "splitDepth",
      value: {
        sum: [
          "narrow",
          {
            product: [
              {
                sum: [
                  { product: [2, "middle"] },
                  { product: [-1, "leg"] },
                  { product: [-1, "narrow"] },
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
      value: { sum: [{ product: [2, "middle"] }, { product: [-1, "band"] }] },
    },
    {
      id: "backLeg",
      value: { sum: [{ product: [2, "middle"] }, { product: [-1, "leg"] }] },
    },
    // 295-298.
    {
      id: "full",
      value: {
        sum: [
          "middle",
          {
            product: [
              { sum: ["middle", { product: [-1, "leg"] }] },
              back.full.y,
            ],
          },
        ],
      },
    },
  ];
}
