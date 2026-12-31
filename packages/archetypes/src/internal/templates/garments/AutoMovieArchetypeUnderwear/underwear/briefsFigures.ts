import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { sectionGirth } from "../garment-pattern/sectionGirth";

/**
 * The figures the points of both faces read.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the figures of Umbra. A
 *   depth is measured down its sheet
 */
export function briefsFigures(
  measures: AutoMovieArchetypeUnderwear.IMeasures,
  cut: AutoMovieArchetypeUnderwear.IBriefsCut,
  block: AutoMovieArchetypeUnderwear.IBriefsBlock,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { split, back, reduction } = block;
  type Formula = IAutoMovieGarmentDeclaration.Formula;
  const sum = (...values: Formula[]): Formula => ({ type: "sum", values });
  const product = (...values: Formula[]): Formula => ({ type: "product", values });
  const { width, height, rise, gusset } = cut;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  return [
    { id: "measures.waist", value: sectionGirth(measures.waist) },
    { id: "measures.hips", value: sectionGirth(measures.hips) },
    { id: "measures.seat", value: sectionGirth(measures.seat) },
    { id: "crossSeam", value: crossSeam },
    { id: "middle", value: { type: "product", values: [height, crossSeam, 0.5] } },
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
    { id: "front.share", value: sum(1, product(-1, reduction)) },
    { id: "back.share", value: sum(1, reduction) },
    ...(["front", "back"] as const).flatMap((face) => [
      { id: `${face}.width`, value: product("width", `${face}.share`) },
      { id: `${face}.seat`, value: product("seat", `${face}.share`) },
      { id: `${face}.dip`, value: product("crossSeam", 0.5, block.dip[face].fall) },
    ]),
    { id: "front.handle", value: product(block.front.side, "front.share") },
    { id: "plain.weight", value: product(2, cut.backExposure) },
    { id: "full.weight", value: sum(1, product(-1, "plain.weight")) },
    { id: "middle.turn", value: product("full.weight", back.middle.turn) },
    { id: "middle.handle", value: product("seat", sum(
      product("plain.weight", back.middle.handle.plain),
      product("full.weight", back.middle.handle.full),
    )) },
    { id: "narrow", value: { type: "product", values: [crossSeamFront, height] } },
    {
      id: "gussetHalf",
      value: { type: "product", values: [crossSeam, 0.5, gusset, width] },
    },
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
