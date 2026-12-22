import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

/** A rubber stamp standing on its face, with a round handle above. */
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
    },
    parts: [
      {
        id: "mount",
        shape: { type: "box", width, height: base, depth },
        color: "#8a5a33",
        surface: "wood",
      },
      {
        id: "handle",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, diameter),
          height: handle,
        },
        color: "#24272c",
        surface: "wood",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "mount", align: { y: "min" } } },
      {
        parent: { part: "mount", align: { y: "max" } },
        child: { part: "handle", align: { y: "min" } },
      },
    ],
    joints: [],
    sites: [
      {
        id: "handle",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(base, scaled(0.5, handle)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "precision",
        aperture: diameter,
        length: diameter,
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
