import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PACKING_TOOLS_BANDS } from "./PACKING_TOOLS_BANDS";
import { PACKING_TOOLS_OPTIONS } from "./PACKING_TOOLS_OPTIONS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;

/** The cut corner of the body as a share of its thickness. */
const CORNER: number = 0.24;

/** The blade channel's height in blade thicknesses. */
const CHANNEL: number = 3;

/** The slit's half width as a share of the slider's width. */
const SLIT: number = 0.2;

/** The authored relative density of the steel blade to the plastic body. */
const STEEL_DENSITY: number = 7;

/**
 * A snap-off box cutter lying along `+Z` with its slider on top.
 *
 * The blade lies in a channel through the body, and a stem in the slit above it
 * joins it to the slider, which moves it along `+Z` by `sliderTravel`.
 */
export function createBoxCutter(
  params: AutoMovieArchetypePackingTools.IBoxCutterParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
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

  const halfBody = scaled(0.5, bodyWidth);
  const halfBlade = scaled(0.5, bladeWidth);
  const corner = scaled(CORNER, bodyThickness);
  const across = difference(halfBody, corner);
  const shoulder = difference(bodyThickness, corner);
  const middle = scaled(0.5, bodyThickness);
  const channelHalf = scaled(0.5 * CHANNEL, bladeThickness);
  const channelLow = difference(middle, channelHalf);
  const channelHigh = sum(middle, channelHalf);
  const channelSide = scaled(0.25, sum(bodyWidth, bladeWidth));
  const slit = scaled(SLIT, sliderWidth);
  const freeLength = difference(
    difference(bodyLength, sliderTravel),
    sliderLength,
  );
  const sliderCenter = sum(freeLength, scaled(0.5, sliderLength));
  const bladeTop = sum(middle, scaled(0.5, bladeThickness));
  const left = (point: Corner): Corner => ({
    x: scaled(-1, point.x),
    y: point.y,
  });
  /** The section's `+X` side from the bottom round to the channel's floor. */
  const side: readonly Corner[] = [
    { x: across, y: 0 },
    { x: halfBody, y: corner },
    { x: halfBody, y: shoulder },
    { x: across, y: bodyThickness },
    { x: slit, y: bodyThickness },
    { x: slit, y: channelHigh },
    { x: channelSide, y: channelHigh },
    { x: channelSide, y: channelLow },
  ];

  return {
    type: "model",
    location,
    id: id ?? "boxCutter",
    name: "box cutter",
    draw: {
      family: "packingTools",
      units: PACKING_TOOLS_UNITS,
      seed,
      fixed,
      bands: PACKING_TOOLS_BANDS.boxCutter,
      choices: { kind: { value: "boxCutter", options: PACKING_TOOLS_OPTIONS } },
      constraints: [
        {
          terms: { bodyLength: 1, sliderTravel: -1, sliderLength: -2 },
          minimum: 0,
          reason: "The slider stops on the body and leaves room for the hand.",
        },
        {
          terms: { bodyLength: 1, bladeLength: -1 },
          minimum: 0,
          reason: "The retracted blade lies inside the body.",
        },
        {
          terms: { bladeLength: 1, sliderTravel: -1, sliderLength: -1 },
          minimum: 0,
          reason: "The slider still holds the blade at full travel.",
        },
        {
          terms: { bodyWidth: 1, bodyThickness: -2 * CORNER, bladeWidth: -1 },
          minimum: 0,
          reason: "The blade's channel leaves the body its side walls.",
        },
        {
          terms: { bodyThickness: 1 - 2 * CORNER, bladeThickness: -CHANNEL },
          minimum: 0,
          reason: "The blade's channel lies between the body's faces.",
        },
        {
          terms: { bodyWidth: 1, bodyThickness: -2 * CORNER, sliderWidth: -1 },
          minimum: 0,
          reason: "The slider lies on the body's flat top.",
        },
        {
          terms: { bladeWidth: 1, sliderWidth: -2 * SLIT },
          minimum: 0,
          reason: "The slit is narrower than the blade it keeps in.",
        },
      ],
    },
    parts: [
      {
        id: "body",
        shape: {
          type: "extrusion",
          outer: [...side, ...[...side].reverse().map(left)],
          depth: bodyLength,
        },
        color: "#e0662a",
      },
      {
        id: "blade",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, halfBlade), y: 0 },
            { x: halfBlade, y: 0 },
            { x: halfBlade, y: bladeLength },
            {
              x: scaled(-1, halfBlade),
              y: difference(bladeLength, scaled(0.6, bladeWidth)),
            },
          ],
          depth: bladeThickness,
        },
        color: "#c8ccd2",
        density: STEEL_DENSITY,
        surface: "steel",
      },
      {
        id: "stem",
        shape: {
          type: "box",
          width: scaled(1.5 * SLIT, sliderWidth),
          height: difference(bodyThickness, bladeTop),
          depth: scaled(0.6, sliderLength),
        },
        color: "#24272b",
      },
      {
        id: "slider",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.5, sliderLength), y: 0 },
            { x: scaled(0.5, sliderLength), y: 0 },
            { x: scaled(0.42, sliderLength), y: sliderRise },
            { x: scaled(0.18, sliderLength), y: scaled(0.7, sliderRise) },
            { x: scaled(-0.18, sliderLength), y: scaled(0.7, sliderRise) },
            { x: scaled(-0.42, sliderLength), y: sliderRise },
          ],
          depth: sliderWidth,
        },
        color: "#24272b",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { x: halfBlade, y: middle, z: bodyLength },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        child: { part: "blade", align: { x: "max", y: "max", z: "center" } },
      },
      {
        parent: { part: null, offset: { y: bladeTop, z: sliderCenter } },
        child: { part: "stem", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: bodyThickness, z: sliderCenter },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        child: { part: "slider" },
      },
    ],
    joints: [
      {
        id: "bladeSlider",
        kind: "slider",
        at: {
          part: null,
          offset: {
            y: sum(bodyThickness, scaled(0.7, sliderRise)),
            z: sliderCenter,
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: sliderTravel,
        carries: ["blade", "stem", "slider"],
      },
    ],
    sites: [
      // The thumb lies in the hollow between the slider's two ridges.
      {
        id: "bladeSliderPad",
        kind: "surface",
        at: { part: "slider", offset: { y: scaled(0.7, sliderRise) } },
        width: scaled(0.36, sliderLength),
        depth: sliderWidth,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "body",
          align: { y: "center", z: "min" },
          offset: { z: scaled(0.5, freeLength) },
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
        at: {
          part: "blade",
          align: { x: "max", y: "max", z: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    stands: true,
    physics: { mass, material: "plastic", rests: "plastic" },
  };
}
