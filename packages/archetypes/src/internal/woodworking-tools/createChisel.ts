import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWoodworkingTool } from "../../models/props/tool/AutoMovieArchetypeWoodworkingTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { WOODWORKING_TOOLS_BANDS } from "./WOODWORKING_TOOLS_BANDS";
import { WOODWORKING_TOOLS_OPTIONS } from "./WOODWORKING_TOOLS_OPTIONS";
import { WOODWORKING_TOOLS_UNITS } from "./WOODWORKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeWoodworkingTool.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

/** The butt's share of the handle diameter, shared by the butt and its site. */
const BUTT_SCALE: number = 0.74;

/** Where the round neck ends and the shoulder widens, as a share of the neck. */
const SHOULDER: number = 0.55;

/** The authored relative density of the steel ferrule, neck and blade to the wood. */
const STEEL_DENSITY: number = 11;

/**
 * A wood chisel with its butt on the origin and everything on one axis
 * toward `+Y`: turned handle, ferrule round its front end, tapered neck, a
 * shoulder that widens to the blade, then the flat blade with a one-sided bevel
 * at its tip.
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

  const halfHandle = scaled(0.5, handleDiameter);
  const halfFerrule = scaled(0.5, ferruleDiameter);
  const halfWidth = scaled(0.5, bladeWidth);
  const halfThickness = scaled(0.5, bladeThickness);
  const freeHandle = difference(handleLength, ferruleLength);
  const shoulderStart = sum(handleLength, scaled(SHOULDER, neckLength));
  const neckEnd = sum(handleLength, neckLength);
  const bladeEnd = sum(neckEnd, bladeLength);
  const buttWidth = scaled(BUTT_SCALE, handleDiameter);
  const bladeProfile = (x: Value): readonly Point[] => [
    { x, y: bladeEnd, z: scaled(-1, halfThickness) },
    { x, y: neckEnd, z: scaled(-1, halfThickness) },
    { x, y: neckEnd, z: halfThickness },
    { x, y: difference(bladeEnd, bevelLength), z: halfThickness },
  ];
  /** The shoulder's level section, as wide as stated and as thick as the blade. */
  const shoulder = (half: Value, y: Value): readonly Point[] => [
    { x: scaled(-1, half), y, z: scaled(-1, halfThickness) },
    { x: half, y, z: scaled(-1, halfThickness) },
    { x: half, y, z: halfThickness },
    { x: scaled(-1, half), y, z: halfThickness },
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
        {
          terms: { ferruleDiameter: 1, bladeThickness: -1 },
          minimum: 0,
          reason: "The neck narrows from the ferrule to the blade's thickness.",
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
            { y: 0, outer: scaled(BUTT_SCALE, halfHandle) },
            { y: scaled(0.1, handleLength), outer: halfHandle },
            { y: scaled(0.55, handleLength), outer: scaled(0.94, halfHandle) },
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
            { y: freeHandle, outer: halfFerrule, inner: halfHandle },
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
            { y: handleLength, outer: scaled(0.6, halfFerrule) },
            { y: shoulderStart, outer: halfThickness },
          ],
        },
        color: "#c4c9ce",
        density: STEEL_DENSITY,
      },
      {
        id: "shoulder",
        shape: {
          type: "loft",
          outer: [
            shoulder(halfThickness, shoulderStart),
            shoulder(halfWidth, neckEnd),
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
            bladeProfile(scaled(-1, halfWidth)),
            bladeProfile(halfWidth),
          ],
        },
        color: "#c4c9ce",
        density: STEEL_DENSITY,
        surface: "steel",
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
          offset: { y: scaled(0.5, freeHandle) },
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
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: bladeWidth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
