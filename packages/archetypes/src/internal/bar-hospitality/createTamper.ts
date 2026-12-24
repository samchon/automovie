import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_COLORS } from "./BAR_HOSPITALITY_COLORS";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";
import { declareTamper } from "./declareTamper";

/** A loose tamper standing on its face. */
export function createTamper(
  params: AutoMovieArchetypeBarHospitality.ITamperParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarHospitality.Affordance,
  Dimension
> {
  const { kind: _kind, location, id, build, colors, ...fixed } = params;
  const { parts, connections, grip } = declareTamper({
    on: { part: null },
    build: { ...BAR_HOSPITALITY_BUILD.tamper, ...build },
    colors: { ...BAR_HOSPITALITY_COLORS.tamper, ...colors },
  });
  const face = quantity<Dimension>("tamperDiameter");
  return {
    type: "model",
    location,
    id: id ?? "barHospitality",
    name: "tamper",
    draw: {
      family: "barHospitality",
      units: BAR_HOSPITALITY_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "tamper",
          options: {
            cocktailShaker: {},
            shakerCap: {},
            espressoMachine: {},
            tamper: {
              limits: authoredLimits(BAR_HOSPITALITY_UNITS, {
                tamperDiameter: "The tamper has a positive face.",
                tamperHeight: "The tamper has a positive height.",
                mass: "The tamper has a positive mass.",
              }),
            },
          },
        },
      },
    },
    parts,
    connections,
    sites: touching([
      grip,
      {
        id: "seat",
        at: {
          part: "tamperFace",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: face,
        depth: face,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
