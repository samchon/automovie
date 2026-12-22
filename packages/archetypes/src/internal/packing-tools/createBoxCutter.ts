import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { PACKING_TOOLS_BANDS } from "./PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Point = Readonly<{ x: Value; y: Value; z: Value }>;

function sub(left: Value, right: Value): Value {
  return { operator: "-", left, right };
}

function mul(left: number, right: Value): Value {
  return { operator: "*", left, right };
}

/** A chamfered rectangle in X and Y at one Z. */
function chamferedXY(
  width: Value,
  height: Value,
  z: Value,
): readonly Point[] {
  const halfWidth = mul(0.5, width);
  const halfHeight = mul(0.5, height);
  const chamfer = mul(0.24, height);
  const across = sub(halfWidth, chamfer);
  const up = sub(halfHeight, chamfer);
  return [
    { x: mul(-1, halfWidth), y: mul(-1, up), z },
    { x: mul(-1, across), y: mul(-1, halfHeight), z },
    { x: across, y: mul(-1, halfHeight), z },
    { x: halfWidth, y: mul(-1, up), z },
    { x: halfWidth, y: up, z },
    { x: across, y: halfHeight, z },
    { x: mul(-1, across), y: halfHeight, z },
    { x: mul(-1, halfWidth), y: up, z },
  ];
}

/** A chamfered rectangle in X and Z at one Y. */
function chamferedXZ(
  width: Value,
  depth: Value,
  y: Value,
): readonly Point[] {
  const halfWidth = mul(0.5, width);
  const halfDepth = mul(0.5, depth);
  const chamfer = mul(0.22, depth);
  const across = sub(halfWidth, chamfer);
  const along = sub(halfDepth, chamfer);
  return [
    { x: mul(-1, halfWidth), y, z: mul(-1, along) },
    { x: mul(-1, across), y, z: mul(-1, halfDepth) },
    { x: across, y, z: mul(-1, halfDepth) },
    { x: halfWidth, y, z: mul(-1, along) },
    { x: halfWidth, y, z: along },
    { x: across, y, z: halfDepth },
    { x: mul(-1, across), y, z: halfDepth },
    { x: mul(-1, halfWidth), y, z: along },
  ];
}

/**
 * A snap-off box cutter along `+Z` with its slider near the nose.
 *
 * The body lies on the floor, the blade retracts to the nose, and the slider
 * moves the blade along `+Z` by `sliderTravel`.
 */
export function createBoxCutter(
  params: AutoMovieArchetypePackingTools.IBoxCutterParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const bodyLength = { dimension: "bodyLength" } as const;
  const bodyWidth = { dimension: "bodyWidth" } as const;
  const bodyThickness = { dimension: "bodyThickness" } as const;
  const bladeLength = { dimension: "bladeLength" } as const;
  const bladeWidth = { dimension: "bladeWidth" } as const;
  const bladeThickness = { dimension: "bladeThickness" } as const;
  const sliderTravel = { dimension: "sliderTravel" } as const;
  const sliderLength = { dimension: "sliderLength" } as const;
  const sliderWidth = { dimension: "sliderWidth" } as const;
  const sliderRise = { dimension: "sliderRise" } as const;
  const mass = { dimension: "mass" } as const;

  const positive = (
    unit: "m" | "kg",
    reason: string,
  ): IAutoMovieModelLimit<Dimension> => ({
    required: true,
    unit,
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: reason,
  });
  const shorter = (
    maximum: Dimension,
    reason: string,
  ): IAutoMovieModelLimit<Dimension> => ({
    required: true,
    unit: "m",
    minimum: 0,
    maximum,
    open: "both",
    source: reason,
  });

  const halfBladeWidth = mul(0.5, bladeWidth);
  const freeLength = sub(sub(bodyLength, sliderTravel), sliderLength);
  const sliderCenterZ = sub(
    sub(bodyLength, sliderTravel),
    mul(0.5, sliderLength),
  );

  return {
    type: "model",
    location: params.location,
    id: params.id ?? "boxCutter",
    name: "box cutter",
    draw: {
      family: "packingTools",
      units: PACKING_TOOLS_UNITS,
      seed,
      fixed: params,
      bands: PACKING_TOOLS_BANDS.boxCutter,
      limits: {
        bodyLength: positive("m", "The body lies along +Z and must have positive length."),
        bodyWidth: positive("m", "The body must have positive width."),
        bodyThickness: positive("m", "The body must have positive thickness."),
        bladeLength: shorter("bodyLength", "The retracted blade lies inside the body."),
        bladeWidth: shorter("bodyWidth", "The blade fits inside the body's width."),
        bladeThickness: shorter("bodyThickness", "The blade fits inside the body's thickness."),
        sliderTravel: shorter("bodyLength", "The slider travels along the body."),
        sliderLength: shorter("bodyLength", "The slider button lies along the body."),
        sliderWidth: shorter("bodyWidth", "The slider button sits on the body's top."),
        sliderRise: positive("m", "The slider button rises above the body."),
        mass: positive("kg", "The complete box cutter has positive mass."),
      },
      constraints: [
        {
          terms: { bodyLength: 1, sliderTravel: -1, sliderLength: -1 },
          minimum: 0,
          reason: "The slider's front edge stays behind the nose at full travel.",
        },
        {
          terms: { bladeLength: 1, sliderTravel: -1 },
          minimum: 0,
          reason: "Part of the blade stays inside the body at full travel.",
        },
      ],
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "loft",
          outer: [
            chamferedXY(mul(0.94, bodyWidth), bodyThickness, 0),
            chamferedXY(bodyWidth, bodyThickness, mul(0.55, bodyLength)),
            chamferedXY(mul(0.86, bodyWidth), bodyThickness, bodyLength),
          ],
        },
        color: "#30343a",
      },
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: [
            { x: mul(-1, halfBladeWidth), y: 0 },
            { x: halfBladeWidth, y: 0 },
            { x: halfBladeWidth, y: bladeLength },
            { x: mul(-1, halfBladeWidth), y: sub(bladeLength, mul(0.6, bladeWidth)) },
          ],
          depth: bladeThickness,
        },
        color: "#c8ccd2",
      },
      {
        id: "slider",
        shape: {
          type: "loft",
          outer: [
            chamferedXZ(sliderWidth, sliderLength, 0),
            chamferedXZ(mul(0.84, sliderWidth), mul(0.84, sliderLength), sliderRise),
          ],
        },
        color: "#e0662a",
      },
    ],
    connections: [
      {
        parent: {
          part: "body",
          align: { y: "center", z: "max" },
          offset: { x: halfBladeWidth },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: {
          part: "blade",
          align: { x: "max", y: "max", z: "center" },
        },
      },
      {
        parent: {
          part: "body",
          align: { y: "max", z: "min" },
          offset: { z: sliderCenterZ },
        },
        child: { part: "slider", align: { y: "min", z: "center" } },
      },
    ],
    joints: [
      {
        id: "bladeSlider",
        kind: "slider",
        at: {
          part: "body",
          align: { y: "max", z: "min" },
          offset: { z: sliderCenterZ },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: sliderTravel,
        carries: ["blade", "slider"],
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "body",
          align: { y: "center", z: "min" },
          offset: { z: mul(0.5, freeLength) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: bodyThickness,
        length: freeLength,
      },
      {
        id: "bladeTip",
        kind: "surface",
        direction: "along",
        symmetry: "none",
        rides: "bladeSlider",
        at: {
          part: "blade",
          align: { x: "max", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    stands: true,
    physics: {
      mass,
      material: "plastic",
      rests: "plastic",
    },
  };
}
