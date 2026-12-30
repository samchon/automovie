import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { DESK_TOOLS_BUILDS } from "./DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "./DESK_TOOLS_COLORS";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

/**
 * A rubber stamp standing on its die: a wooden mount under a turned handle with
 * a waist and a knob.
 */
export function createRubberStamp(
  params: AutoMovieArchetypeDeskTools.IStampParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build: made, colors: chosen, ...fixed } = params;
  const build = { ...DESK_TOOLS_BUILDS.rubberStamp, ...made };
  const colors = { ...DESK_TOOLS_COLORS.rubberStamp, ...chosen };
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
          terms: { faceDepth: 1, handleDiameter: scaled<never>(-1, build.handle[0]!.radius) },
          minimum: 0,
          reason: "The handle's foot stands on the mount.",
        },
      ],
    },
    parts: [
      {
        id: "die",
        shape: { type: "box", width, height: scaled(build.die, base), depth },
        color: colors.die,
        surface: "rubber",
      },
      {
        id: "mount",
        shape: {
          type: "box",
          width,
          height: scaled(difference<never>(1, build.die), base),
          depth,
        },
        color: colors.mount,
        surface: "wood",
      },
      {
        id: "handle",
        shape: {
          type: "tube",
          stations: build.handle.map((row) => ({
            y: scaled(row.at, handle),
            outer: scaled(row.radius, radius),
          })),
        },
        color: colors.handle,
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
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(base, scaled(0.5, handle)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length: handle,
      },
      {
        id: "stampFace",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "wood",
      rests: "rubber",
    },
  };
}
type Dimension = AutoMovieArchetypeDeskTools.Dimension;

type Affordance = AutoMovieArchetypeDeskTools.Affordance;
