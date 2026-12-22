import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;

const STEEL: string = "#c9ccd0";

/**
 * A three-piece shaker standing on its tin: the tin, a strainer shoulder and
 * neck, and a cap that lifts straight off.
 */
export function createCocktailShaker(
  params: AutoMovieArchetypeBarHospitality.IShakerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const base = scaled(0.5, quantity<Dimension>("baseDiameter"));
  const tin = scaled(0.5, quantity<Dimension>("tinDiameter"));
  const height = quantity<Dimension>("tinHeight");
  const wall = quantity<Dimension>("wallThickness");
  const neck = scaled(0.5, quantity<Dimension>("neckDiameter"));
  const shoulder = quantity<Dimension>("shoulderHeight");
  const neckHeight = quantity<Dimension>("neckHeight");
  const cap = quantity<Dimension>("capHeight");
  const top = sum<Dimension>(height, shoulder);
  const capRadius = sum<Dimension>(neck, wall);
  return {
    type: "model",
    location,
    id: id ?? "barHospitality",
    name: "cocktailShaker",
    draw: {
      family: "barHospitality",
      units: BAR_HOSPITALITY_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "cocktailShaker",
          options: {
            cocktailShaker: {
              limits: authoredLimits(BAR_HOSPITALITY_UNITS, {
                baseDiameter: "The tin stands on a positive base.",
                tinDiameter: "The tin has a positive mouth.",
                tinHeight: "The tin has a positive height.",
                wallThickness: "The steel has a positive thickness.",
                neckDiameter: "The neck has a positive diameter.",
                shoulderHeight: "The strainer rises to the neck.",
                neckHeight: "The neck has a positive height.",
                capHeight: "The cap has a positive height.",
                mass: "The shaker has a positive mass.",
              }),
            },
            espressoMachine: {},
          },
        },
      },
      constraints: [
        {
          terms: { tinDiameter: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The strainer narrows to its neck.",
        },
        {
          terms: { baseDiameter: 1, wallThickness: -4 },
          minimum: 0,
          reason: "The tin is hollow down to its floor.",
        },
        {
          terms: { capHeight: 1, neckHeight: -1 },
          minimum: 0,
          reason: "The cap covers the neck.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: base, height: wall },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "tin",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: base, inner: difference(base, wall) },
            { y: height, outer: tin, inner: difference(tin, wall) },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "strainer",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: tin, inner: difference(tin, wall) },
            { y: shoulder, outer: neck, inner: difference(neck, wall) },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "neck",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: neck, inner: difference(neck, wall) },
            { y: neckHeight, outer: neck, inner: difference(neck, wall) },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "cap",
        shape: { type: "cylinder", radius: capRadius, height: wall },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "capWall",
        shape: {
          type: "tube",
          segments: 32,
          stations: [
            { y: 0, outer: capRadius, inner: neck },
            { y: cap, outer: capRadius, inner: neck },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      { parent: { part: null }, child: { part: "tin", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "strainer", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: top } },
        child: { part: "neck", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: top } },
        child: { part: "capWall", align: { y: "min" } },
      },
      {
        parent: { part: null, offset: { y: sum(top, cap) } },
        child: { part: "cap", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "cap",
        kind: "slider",
        at: {
          part: null,
          offset: { y: top },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: sum(cap, neckHeight),
        carries: ["cap", "capWall"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "tinGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, height) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: sum(base, tin),
        length: height,
        rides: null,
      },
      {
        id: "strainerTop",
        kind: "surface",
        at: { part: null, offset: { y: top } },
        width: scaled(2, neck),
        depth: scaled(2, neck),
        rides: null,
      },
      {
        id: "pourMouth",
        kind: "socket",
        direction: "along",
        at: { part: "neck", align: { y: "max" } },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
