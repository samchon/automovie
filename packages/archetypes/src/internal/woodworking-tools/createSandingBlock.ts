import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";
import { add, chamferedXZ, mul, sub } from "../hobby-geometry/hobbyGeometry";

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
  const shoulder = add(sheetThickness, mul(0.45, blockHeight));
  const top = add(sheetThickness, blockHeight);
  const halfLength = mul(0.5, blockLength);
  const innerHalfLength = sub(halfLength, sheetThickness);
  const innerLength = sub(blockLength, mul(2, sheetThickness));
  const topLength = mul(0.82, innerLength);
  const topWidth = mul(0.82, blockWidth);
  const sheetOutline: readonly { readonly x: Value; readonly y: Value }[] = [
    { x: 0, y: mul(-1, halfLength) },
    { x: 0, y: halfLength },
    { x: shoulder, y: halfLength },
    { x: shoulder, y: innerHalfLength },
    { x: sheetThickness, y: innerHalfLength },
    { x: sheetThickness, y: mul(-1, innerHalfLength) },
    { x: shoulder, y: mul(-1, innerHalfLength) },
    { x: shoulder, y: mul(-1, halfLength) },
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
          terms: { blockLength: 1, sheetThickness: -2, blockWidth: -0.28 },
          minimum: 0,
          reason: "The block between the sheet's ends outruns its cut corners.",
        },
      ],
    },
    parts: [
      {
        id: "sheet",
        shape: {
          type: "extrusion",
          outer: sheetOutline,
          depth: blockWidth,
        },
        color: "#3b2f2a",
      },
      {
        id: "block",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ(blockWidth, innerLength, sheetThickness),
            chamferedXZ(blockWidth, innerLength, shoulder),
            chamferedXZ(topWidth, topLength, top),
          ],
        },
        color: "#b58b5a",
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
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "block",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: blockWidth,
        length: topLength,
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
    ],
    physics: {
      mass,
      material: "wood",
    },
  };
}
