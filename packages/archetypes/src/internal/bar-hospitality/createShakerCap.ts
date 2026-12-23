import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;

const STEEL: string = "#c9ccd0";

/** A shaker's hollow cap standing on its open rim. */
export function createShakerCap(
  params: AutoMovieArchetypeBarHospitality.IShakerCapParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, ...fixed } = params;
  const made = { ...BAR_HOSPITALITY_BUILD.shakerCap, ...build };
  const wall = quantity<Dimension>("wallThickness");
  const neck = scaled(0.5, quantity<Dimension>("neckDiameter"));
  const height = quantity<Dimension>("capHeight");
  const radius = sum<Dimension>(neck, wall);
  const crown = scaled(made.crown, radius);
  return {
    type: "model",
    location,
    id: id ?? "barHospitality",
    name: "shakerCap",
    draw: {
      family: "barHospitality",
      units: BAR_HOSPITALITY_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "shakerCap",
          options: {
            cocktailShaker: {},
            shakerCap: {
              limits: authoredLimits(BAR_HOSPITALITY_UNITS, {
                wallThickness: "The steel has a positive thickness.",
                neckDiameter: "The cap fits over a positive neck.",
                neckHeight: "The cap fits over a positive neck.",
                capHeight: "The cap has a positive height.",
                mass: "The cap has a positive mass.",
              }),
            },
            espressoMachine: {},
            tamper: {},
          },
        },
      },
      // @todo The compiler has no relation that keeps two parts apart by a
      // stated distance; it takes the place of these sums of sizes.
      constraints: [
        {
          terms: { capHeight: made.straight, neckHeight: -1 },
          minimum: 0,
          reason: "The cap's straight wall covers the neck.",
        },
      ],
    },
    parts: [
      {
        id: "wall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: radius, inner: neck },
            { y: scaled(made.straight, height), outer: radius, inner: neck },
            { y: height, outer: crown, inner: scaled(made.crown, neck) },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "top",
        shape: { type: "cylinder", radius: crown, height: wall },
        color: STEEL,
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "wall", align: { y: "min" } } },
      {
        parent: { part: "wall", align: { y: "max" } },
        child: { part: "top", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5 * made.straight, height) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(2, radius),
        length: scaled(made.straight, height),
      },
      { id: "seat", kind: "socket", at: { part: null } },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
