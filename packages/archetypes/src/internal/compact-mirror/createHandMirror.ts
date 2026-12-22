import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCompactMirror } from "../../models/props/household/AutoMovieArchetypeCompactMirror";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { COMPACT_MIRROR_UNITS } from "./COMPACT_MIRROR_UNITS";

type Dimension = AutoMovieArchetypeCompactMirror.Dimension;
type Affordance = AutoMovieArchetypeCompactMirror.Affordance;

/** A framed vanity mirror lying on its back, its handle toward `+Z`. */
export function createHandMirror(
  params: AutoMovieArchetypeCompactMirror.IHandMirrorParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const radius = scaled(0.5, quantity<Dimension>("diameter"));
  const thickness = quantity<Dimension>("thickness");
  const inner = difference<Dimension>(radius, quantity("frameWidth"));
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
      ],
    },
    parts: [
      {
        id: "frame",
        shape: {
          type: "tube",
          segments: 48,
          stations: [
            { y: 0, outer: radius, inner },
            { y: thickness, outer: radius, inner },
          ],
        },
        color: "#b58a62",
        surface: "wood",
      },
      {
        id: "back",
        shape: {
          type: "cylinder",
          radius: inner,
          height: scaled(0.5, thickness),
        },
        color: "#b58a62",
        surface: "wood",
      },
      {
        id: "glass",
        shape: {
          type: "cylinder",
          radius: inner,
          height: scaled(0.05, thickness),
        },
        color: "#cfe4ee",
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
          sides: 16,
          latitudes: 3,
          from: { part: null, offset: { y: axis, z: inner } },
          to: {
            part: null,
            offset: { y: axis, z: sum<Dimension>(radius, handleLength) },
          },
        },
        color: "#b58a62",
        surface: "wood",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "frame", align: { y: "min" } } },
      { parent: { part: null }, child: { part: "back", align: { y: "min" } } },
      {
        parent: { part: "back", align: { y: "max" } },
        child: { part: "glass", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "half",
        at: {
          part: "handle",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: handleThickness,
        length: handleLength,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { part: "glass", align: { y: "max" } },
        width: glass,
        depth: glass,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
      rests: "wood",
    },
  };
}
