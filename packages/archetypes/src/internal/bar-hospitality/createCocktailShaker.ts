import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";

type Dimension = AutoMovieArchetypeBarHospitality.Dimension;
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const STEEL: string = "#c9ccd0";

/** Rows and columns of the strainer's holes, a share of its radius. */
const HOLES = [-0.5, 0, 0.5] as const;

/**
 * A three-piece shaker standing on its tin: the tin, a shoulder with a strainer
 * plate across the foot of its neck, and a cap that lifts straight off.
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
  const mouth = difference<Dimension>(neck, wall);
  const shoulder = quantity<Dimension>("shoulderHeight");
  const neckHeight = quantity<Dimension>("neckHeight");
  const cap = quantity<Dimension>("capHeight");
  const top = sum<Dimension>(height, shoulder);
  const capRadius = sum<Dimension>(neck, wall);
  const crown = scaled(0.75, capRadius);
  const circle = (x: Bind, y: Bind, radius: Bind, segments: number) => [
    { center: { x, y }, radii: { x: radius, y: radius }, from: 0, to: 360, segments },
  ];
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
          terms: { neckDiameter: 1, wallThickness: -4 },
          minimum: 0,
          reason: "The drink pours through the neck.",
        },
        {
          terms: { capHeight: 0.8, neckHeight: -1 },
          minimum: 0,
          reason: "The cap's straight wall covers the neck.",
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
            {
              y: scaled(0.5, shoulder),
              outer: sum(scaled(0.75, tin), scaled(0.25, neck)),
              inner: difference(
                sum<Dimension>(scaled(0.75, tin), scaled(0.25, neck)),
                wall,
              ),
            },
            { y: shoulder, outer: neck, inner: mouth },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "strainerPlate",
        shape: {
          type: "extrusion",
          outer: circle(0, 0, mouth, 32),
          holes: HOLES.flatMap((x) =>
            HOLES.map((y) =>
              circle(scaled(x, mouth), scaled(y, mouth), scaled(0.13, mouth), 8),
            ),
          ),
          depth: wall,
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
            { y: 0, outer: neck, inner: mouth },
            { y: neckHeight, outer: neck, inner: mouth },
          ],
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "cap",
        shape: { type: "cylinder", radius: crown, height: wall },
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
            { y: scaled(0.8, cap), outer: capRadius, inner: neck },
            { y: cap, outer: crown, inner: scaled(0.75, neck) },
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
        parent: { part: null, offset: { y: top }, turn: { x: -90 } },
        child: { part: "strainerPlate", align: { z: "min" } },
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
        id: "capGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: sum(top, scaled(0.4, cap)) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: scaled(2, capRadius),
        length: scaled(0.8, cap),
        rides: "cap",
      },
      {
        id: "strainerTop",
        kind: "surface",
        at: { part: null, offset: { y: sum(top, wall) } },
        width: scaled(2, mouth),
        depth: scaled(2, mouth),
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
