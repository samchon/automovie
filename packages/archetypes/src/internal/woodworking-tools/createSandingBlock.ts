import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * A hand sanding block whose wood grip sits in one thin abrasive sheet.
 *
 * The sheet is a U extrusion across the width, covering the bottom and both Z
 * ends up to the block's shoulder; its grit face points down along `-Y`.
 */
export function createSandingBlock(
  params: AutoMovieArchetypeWoodworkingTool.ISandingBlockParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodworkingTool.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const blockLength = { dimension: "blockLength" } as const;
  const blockWidth = { dimension: "blockWidth" } as const;
  const blockHeight = { dimension: "blockHeight" } as const;
  const sheetThickness = { dimension: "sheetThickness" } as const;
  const mass = { dimension: "mass" } as const;
  const topInset = { dimension: "topInset" } as const;
  const cut = { dimension: "cornerCut" } as const;
  const shoulder = sum(sheetThickness, { dimension: "sheetRise" });
  const top = sum(sheetThickness, blockHeight);
  const halfWidth = scaled(0.5, blockWidth);
  const halfLength = scaled(0.5, blockLength);
  const innerHalf = difference(halfLength, sheetThickness);
  const topHalf = difference(innerHalf, topInset);
  const sheetOutline: readonly { readonly x: Value; readonly y: Value }[] = [
    { x: 0, y: scaled(-1, halfLength) },
    { x: 0, y: halfLength },
    { x: shoulder, y: halfLength },
    { x: shoulder, y: innerHalf },
    { x: sheetThickness, y: innerHalf },
    { x: sheetThickness, y: scaled(-1, innerHalf) },
    { x: shoulder, y: scaled(-1, innerHalf) },
    { x: shoulder, y: scaled(-1, halfLength) },
  ];

  return {
    type: "model",
    location,
    id: id ?? "sandingBlock",
    name: "sanding block",
    draw: {
      family: "woodworkingTool",
      units: WOODWORKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: WOODWORKING_TOOLS_BANDS.sandingBlock,
      choices: {
        kind: { value: "sandingBlock", options: WOODWORKING_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: {
            blockLength: 1,
            sheetThickness: -2,
            topInset: -2,
            cornerCut: -2,
          },
          minimum: 0,
          reason: "The block between the sheet's ends outruns its cut corners.",
        },
        {
          terms: { blockWidth: 1, topInset: -2, cornerCut: -2 },
          minimum: 0,
          reason: "The top keeps a width between its cut corners.",
        },
        {
          terms: { blockHeight: 1, sheetRise: -1 },
          minimum: 0,
          reason: "The sheet's ends rise no higher than the block.",
        },
      ],
    },
    parts: [
      {
        id: "sheet",
        shape: { type: "extrusion", outer: sheetOutline, depth: blockWidth },
        color: "#3b2f2a",
        density: MATERIAL_DENSITIES.paper,
      },
      {
        id: "block",
        shape: {
          type: "loft",
          outer: [
            chamferedSection("xz", sheetThickness, halfWidth, innerHalf, cut),
            chamferedSection("xz", shoulder, halfWidth, innerHalf, cut),
            chamferedSection(
              "xz",
              top,
              difference(halfWidth, topInset),
              topHalf,
              cut,
            ),
          ],
        },
        color: "#b58b5a",
        density: MATERIAL_DENSITIES.beech,
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        child: { part: "sheet", align: { x: "min", y: "center", z: "center" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "block",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: blockWidth,
        length: scaled(2, topHalf),
      },
      {
        id: "gritFace",
        kind: "surface",
        direction: "normal",
        symmetry: "none",
        at: {
          part: "sheet",
          align: { x: "min", y: "center", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: blockWidth,
        depth: blockLength,
      },
    ]),
    physics: { mass, material: "wood" },
  };
}
