import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { SURFACE_ROUGHNESS } from "../authored-measures/SURFACE_ROUGHNESS";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { COMPACT_MIRROR_COLORS } from "./COMPACT_MIRROR_COLORS";
import { COMPACT_MIRROR_UNITS } from "./COMPACT_MIRROR_UNITS";
import { HAND_MIRROR_BUILD } from "./HAND_MIRROR_BUILD";

/** A framed vanity mirror lying on its back, its handle toward `+Z`. */
export function createHandMirror(
  params: AutoMovieArchetypeCompactMirror.IHandMirrorParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, colors: chosen, ...fixed } = params;
  const { bevel: edge, back, glass: pane } = { ...HAND_MIRROR_BUILD, ...build };
  const colors = { ...COMPACT_MIRROR_COLORS.handMirror, ...chosen };
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const thickness = quantity<Dimension>("thickness");
  const frameWidth = quantity<Dimension>("frameWidth");
  const inner = difference<Dimension>(radius, frameWidth);
  const bevel = scaled(edge, thickness);
  const bevelled = difference<Dimension>(radius, bevel);
  const glass = scaled(2, inner);
  const handleThickness = quantity<Dimension>("handleThickness");
  const axis = scaled(0.5, handleThickness);
  const handleLength = quantity<Dimension>("handleLength");
  return {
    type: "model",
    location,
    id: id ?? "compactMirror",
    name: "hand mirror",
    draw: {
      family: "compactMirror",
      units: COMPACT_MIRROR_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "handMirror",
          options: {
            clamshellCompact: {},
            handMirror: {
              limits: authoredLimits(COMPACT_MIRROR_UNITS, {
                diameter: "The round head is a positive diameter.",
                thickness: "The head has a positive thickness.",
                frameWidth: "The frame has a positive width.",
                handleLength: "The handle reaches beyond the head.",
                handleWidth: "The handle has a positive width.",
                handleThickness: "The handle has a positive thickness.",
                mass: "The mirror has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: { diameter: 0.5, frameWidth: -1 },
          minimum: 0,
          reason: "The frame leaves a glass inside it.",
        },
        {
          terms: { frameWidth: 1, thickness: scaled<never>(-2, edge) },
          minimum: 0,
          reason: "The frame is wide beside its bevelled edge.",
        },
        {
          terms: { handleLength: 1, handleThickness: -0.5 },
          minimum: 0,
          reason: "The handle is longer than its round end.",
        },
      ],
    },
    parts: [
      {
        id: "frame",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: bevelled, inner },
            { y: bevel, outer: radius, inner },
            { y: difference(thickness, bevel), outer: radius, inner },
            { y: thickness, outer: bevelled, inner },
          ],
        },
        color: colors.frame,
        roughness: SURFACE_ROUGHNESS.smoothWood,
        surface: "wood",
      },
      {
        id: "back",
        shape: {
          type: "cylinder",
          radius: inner,
          height: scaled(back, thickness),
        },
        color: colors.frame,
        roughness: SURFACE_ROUGHNESS.smoothWood,
        surface: "wood",
      },
      {
        id: "glass",
        shape: {
          type: "cylinder",
          radius: inner,
          height: scaled(pane, thickness),
        },
        color: colors.glass,
        roughness: 0,
        surface: "glass",
        drawn: true,
      },
      {
        id: "handle",
        shape: {
          type: "oval",
          across: scaled(0.5, quantity<Dimension>("handleWidth")),
          along: axis,
          from: {
            part: null,
            offset: {
              y: axis,
              z: difference<Dimension>(radius, scaled(0.5, frameWidth)),
            },
          },
          to: {
            part: null,
            offset: {
              y: axis,
              z: difference<Dimension>(sum(radius, handleLength), axis),
            },
          },
          end: axis,
        },
        color: colors.frame,
        roughness: SURFACE_ROUGHNESS.smoothWood,
        surface: "wood",
      },
    ],
    // The handle starts in the middle of the frame.
    fits: [{ parts: ["frame", "handle"], depth: scaled(0.5, frameWidth) }],
    connections: [
      { parent: { part: null }, child: { part: "frame", align: { y: "min" } } },
      { parent: { part: null }, child: { part: "back", align: { y: "min" } } },
      {
        parent: { part: "back", align: { y: "max" } },
        child: { part: "glass", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "half",
        at: {
          part: null,
          offset: {
            y: axis,
            z: sum<Dimension>(radius, scaled(0.5, handleLength)),
          },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handleThickness,
        length: handleLength,
      },
      {
        id: "face",
        at: { part: "glass", align: { y: "max" } },
        width: glass,
        depth: glass,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "wood",
    },
  };
}
type Dimension = AutoMovieArchetypeCompactMirror.Dimension;

type Affordance = AutoMovieArchetypeCompactMirror.Affordance;
