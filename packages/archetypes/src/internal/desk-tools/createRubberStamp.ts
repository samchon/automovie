import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

/**
 * A rubber stamp standing on its die: a wooden mount under a turned handle with
 * a waist and a knob.
 */
export function createRubberStamp(
  params: AutoMovieArchetypeDeskTools.IStampParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const width = quantity<Dimension>("faceWidth");
  const depth = quantity<Dimension>("faceDepth");
  const base = quantity<Dimension>("baseHeight");
  const handle = quantity<Dimension>("handleHeight");
  const diameter = quantity<Dimension>("handleDiameter");
  const radius = scaled(0.5, diameter);
  return {
    type: "model",
    location,
    id: id ?? "deskTools",
    name: "rubberStamp",
    draw: {
      family: "deskTools",
      units: DESK_TOOLS_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "rubberStamp",
          options: {
            stapler: {},
            rubberStamp: {
              limits: authoredLimits(DESK_TOOLS_UNITS, {
                faceWidth: "The stamp face has a positive width.",
                faceDepth: "The stamp face has a positive depth.",
                baseHeight: "The mount has a positive height.",
                handleHeight: "The handle stands above the mount.",
                handleDiameter: "Fingers close round a positive handle.",
                mass: "The stamp has a positive mass.",
              }),
            },
            inkPad: {},
            fileFolder: {},
          },
        },
      },
      constraints: [
        {
          terms: { faceDepth: 1, handleDiameter: -0.8 },
          minimum: 0,
          reason: "The handle's foot stands on the mount.",
        },
      ],
    },
    parts: [
      {
        id: "die",
        shape: { type: "box", width, height: scaled(0.15, base), depth },
        color: "#a34a3c",
        surface: "rubber",
      },
      {
        id: "mount",
        shape: { type: "box", width, height: scaled(0.85, base), depth },
        color: "#8a5a33",
        surface: "wood",
      },
      {
        id: "handle",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: scaled(0.8, radius) },
            { y: scaled(0.1, handle), outer: scaled(0.75, radius) },
            { y: scaled(0.35, handle), outer: scaled(0.5, radius) },
            { y: scaled(0.6, handle), outer: scaled(0.85, radius) },
            { y: scaled(0.78, handle), outer: radius },
            { y: scaled(0.93, handle), outer: scaled(0.8, radius) },
            { y: handle, outer: scaled(0.4, radius) },
          ],
        },
        color: "#24272c",
        surface: "wood",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "die", align: { y: "min" } } },
      {
        parent: { part: "die", align: { y: "max" } },
        child: { part: "mount", align: { y: "min" } },
      },
      {
        parent: { part: "mount", align: { y: "max" } },
        child: { part: "handle", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(base, scaled(0.65, handle)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: scaled(0.7, handle),
      },
      {
        id: "stampFace",
        kind: "surface",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "wood",
      rests: "rubber",
    },
  };
}
