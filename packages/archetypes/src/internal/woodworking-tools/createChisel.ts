import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";
import { add, mul, sub } from "../hobby-geometry/hobbyGeometry";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/** The butt's share of the handle diameter, shared by the butt and its site. */
const BUTT_SCALE: number = 0.74;

/** The relative density of the steel ferrule, neck and blade to the wood. */
const STEEL_DENSITY: number = 11;

/**
 * A wood chisel with its butt on the origin and everything on one axis
 * toward `+Y`: turned handle, ferrule round its front end, tapered neck, then
 * a flat blade with a one-sided bevel at its tip.
 */
export function createChisel(
  params: AutoMovieArchetypeWoodworkingTool.IChiselParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWoodworkingTool.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const handleLength = { dimension: "handleLength" } as const;
  const handleDiameter = { dimension: "handleDiameter" } as const;
  const ferruleLength = { dimension: "ferruleLength" } as const;
  const ferruleDiameter = { dimension: "ferruleDiameter" } as const;
  const neckLength = { dimension: "neckLength" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bevelLength = { dimension: "bevelLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const bladeThickness = { dimension: "bladeThickness" } as const;
  const mass = { dimension: "mass" } as const;

  const half = (right: Value): Value => mul(0.5, right);
  const halfHandle = half(handleDiameter);
  const halfFerrule = half(ferruleDiameter);
  const halfBladeWidth = half(bladeWidth);
  const halfBladeThickness = half(bladeThickness);
  const ferruleStart = sub(handleLength, ferruleLength);
  const neckEnd = add(handleLength, neckLength);
  const bladeEnd = add(neckEnd, bladeLength);
  const bevelStart = sub(bladeEnd, bevelLength);
  const freeHandle = sub(handleLength, ferruleLength);
  const buttWidth = mul(BUTT_SCALE, handleDiameter);
  const bladeProfile = (x: Value): readonly Point[] => [
    { x, y: bladeEnd, z: mul(-1, halfBladeThickness) },
    { x, y: neckEnd, z: mul(-1, halfBladeThickness) },
    { x, y: neckEnd, z: halfBladeThickness },
    { x, y: bevelStart, z: halfBladeThickness },
  ];

  return {
    type: "model",
    location,
    id: id ?? "chisel",
    name: "chisel",
    draw: {
      family: "woodworkingTool",
      units: WOODWORKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: WOODWORKING_TOOLS_BANDS.chisel,
      choices: {
        kind: { value: "chisel", options: WOODWORKING_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { handleLength: 1, ferruleLength: -1 },
          minimum: 0,
          reason: "The ferrule lies round the handle's front end.",
        },
        {
          terms: { bladeLength: 1, bevelLength: -1 },
          minimum: 0,
          reason: "The bevel lies within the blade's length.",
        },
        {
          terms: { ferruleDiameter: 1, handleDiameter: -1 },
          minimum: 0,
          reason: "The ferrule bore wraps the handle's diameter.",
        },
      ],
    },
    parts: [
      {
        id: "handle",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: 0, outer: mul(BUTT_SCALE, halfHandle) },
            { y: mul(0.1, handleLength), outer: halfHandle },
            { y: mul(0.55, handleLength), outer: mul(0.94, halfHandle) },
            { y: handleLength, outer: halfHandle },
          ],
        },
        color: "#8a5a32",
      },
      {
        id: "ferrule",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: ferruleStart, outer: halfFerrule, inner: halfHandle },
            { y: handleLength, outer: halfFerrule, inner: halfHandle },
          ],
        },
        color: "#b9bec4",
        density: STEEL_DENSITY,
      },
      {
        id: "neck",
        shape: {
          type: "tube",
          segments: 24,
          stations: [
            { y: handleLength, outer: halfFerrule },
            { y: neckEnd, outer: halfBladeThickness },
          ],
        },
        color: "#c4c9ce",
        density: STEEL_DENSITY,
      },
      {
        id: "blade",
        shape: {
          type: "loft",
          outer: [
            bladeProfile(mul(-1, halfBladeWidth)),
            bladeProfile(halfBladeWidth),
          ],
        },
        color: "#c4c9ce",
        density: STEEL_DENSITY,
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "min" },
          offset: { y: half(freeHandle) },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: handleDiameter,
        length: freeHandle,
      },
      {
        id: "strikeButt",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: {
          part: "handle",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 } },
        },
        width: buttWidth,
        depth: buttWidth,
      },
      {
        id: "bladeEdge",
        kind: "surface",
        direction: "along",
        symmetry: "none",
        at: {
          part: "blade",
          align: { x: "center", y: "max", z: "min" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bladeWidth,
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
    },
  };
}
