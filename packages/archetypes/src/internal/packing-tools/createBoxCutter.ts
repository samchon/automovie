import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePackingTools } from "../../models/props/tool/AutoMovieArchetypePackingTools";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { scaled } from "../authored-measures/scaled";
import { statedLimits } from "../authored-measures/statedLimits";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { BOX_CUTTER_BUILD } from "./BOX_CUTTER_BUILD";
import { PACKING_TOOLS_OPTIONS } from "./PACKING_TOOLS_OPTIONS";
import { PACKING_TOOLS_UNITS } from "./PACKING_TOOLS_UNITS";

type Dimension = AutoMovieArchetypePackingTools.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Corner = Readonly<{ x: Value; y: Value }>;


/**
 * A snap-off box cutter lying along `+Z` with its slider on top.
 *
 * The blade lies in a channel through the body, and a stem in the slit above it
 * joins it to the slider, which moves it along `+Z` by `sliderTravel`.
 *
 * @todo Waits for a part of the engine that breaks off along a score. Then
 *   `blade` loses its worn tip at the next score.
 */
export function createBoxCutter(
  params: AutoMovieArchetypePackingTools.IBoxCutterParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePackingTools.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, build, ...fixed } = params;
  const form = { ...BOX_CUTTER_BUILD, ...build };
  const { hollow, paint } = form;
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
  const corner = { dimension: "cornerCut" } as const;
  const across = difference(halfBody, corner);
  const shoulder = difference(bodyThickness, corner);
  const middle = scaled(0.5, bodyThickness);
  const channelHalf = scaled(0.5, { dimension: "channelHeight" });
  const channelLow = difference(middle, channelHalf);
  const channelHigh = sum(middle, channelHalf);
  const channelSide = scaled(0.25, sum(bodyWidth, bladeWidth));
  const slitWidth = { dimension: "slitWidth" } as const;
  const slit = scaled(0.5, slitWidth);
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
      choices: {
        kind: {
          value: "boxCutter",
          options: {
            ...PACKING_TOOLS_OPTIONS,
            boxCutter: {
              limits: {
                ...PACKING_TOOLS_OPTIONS.boxCutter.limits,
                ...statedLimits<Dimension>(fixed, PACKING_TOOLS_UNITS, {
                  cornerCut: "The body's long edges are cut off for the hand.",
                  channelHeight: "The blade lies in a channel.",
                  slitWidth: "The stem passes a slit.",
                }),
              },
              laws: openLaws<Dimension>(fixed, {
                cornerCut: scaled(0.24, bodyThickness),
                channelHeight: scaled(3, bladeThickness),
                slitWidth: scaled(0.4, sliderWidth),
              }),
            },
          },
        },
      },
      // Every row divides a length or a section of the one cutter.
      constraints: [
        {
          terms: { channelHeight: 1, bladeThickness: -1 },
          minimum: 0,
          reason: "The blade lies free in its channel.",
        },
        {
          terms: { sliderWidth: 1, slitWidth: -1 },
          minimum: 0,
          reason: "The slider covers the slit.",
        },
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
          terms: { bodyWidth: 1, cornerCut: -2, bladeWidth: -1 },
          minimum: 0,
          reason: "The blade's channel leaves the body its side walls.",
        },
        {
          terms: { bodyThickness: 1, cornerCut: -2, channelHeight: -1 },
          minimum: 0,
          reason: "The blade's channel lies between the body's faces.",
        },
        {
          terms: { bodyWidth: 1, cornerCut: -2, sliderWidth: -1 },
          minimum: 0,
          reason: "The slider lies on the body's flat top.",
        },
        {
          terms: { bladeWidth: 1, slitWidth: -1 },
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
        color: paint.body,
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
              y: difference(bladeLength, scaled(form.slant, bladeWidth)),
            },
          ],
          depth: bladeThickness,
        },
        color: paint.blade,
        density: form.density,
        surface: "steel",
      },
      {
        id: "stem",
        shape: {
          type: "box",
          width: scaled(form.stemWide, slitWidth),
          height: difference(bodyThickness, bladeTop),
          depth: scaled(form.stemLong, sliderLength),
        },
        color: paint.slider,
      },
      {
        id: "slider",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-0.5, sliderLength), y: 0 },
            { x: scaled(0.5, sliderLength), y: 0 },
            { x: scaled(form.ridge / 2, sliderLength), y: sliderRise },
            { x: scaled(hollow.long / 2, sliderLength), y: scaled(hollow.up, sliderRise) },
            { x: scaled(-hollow.long / 2, sliderLength), y: scaled(hollow.up, sliderRise) },
            { x: scaled(-form.ridge / 2, sliderLength), y: sliderRise },
          ],
          depth: sliderWidth,
        },
        color: paint.slider,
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
            y: sum(bodyThickness, scaled(hollow.up, sliderRise)),
            z: sliderCenter,
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: sliderTravel,
        carries: ["blade", "stem", "slider"],
      },
    ],
    sites: touching([
      // The thumb lies in the hollow between the slider's two ridges.
      {
        id: "bladeSliderPad",
        kind: "surface",
        at: { part: "slider", offset: { y: scaled(hollow.up, sliderRise) } },
        width: scaled(hollow.long, sliderLength),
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
    ]),
    stands: true,
    physics: { mass, material: "plastic", rests: "plastic" },
  };
}
