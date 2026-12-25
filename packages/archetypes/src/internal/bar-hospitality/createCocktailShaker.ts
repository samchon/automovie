import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarHospitality } from "../../models/props/household/AutoMovieArchetypeBarHospitality";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { streamOf } from "../vessel-contents/streamOf";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_UNITS } from "./BAR_HOSPITALITY_UNITS";
import { SHAKER_COLOR } from "./SHAKER_COLOR";

/**
 * An uncapped shaker standing on its tin: the tin, and a shoulder with a strainer
 * plate across the foot of its neck.
 */
export function createCocktailShaker(
  params: AutoMovieArchetypeBarHospitality.IShakerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind: _kind,
    location,
    id,
    build,
    color = SHAKER_COLOR,
    stream,
    ...fixed
  } = params;
  const made = { ...BAR_HOSPITALITY_BUILD.cocktailShaker, ...build };
  const base = scaled(0.5, quantity<Dimension>("baseDiameter"));
  const tin = scaled(0.5, quantity<Dimension>("tinDiameter"));
  const height = quantity<Dimension>("tinHeight");
  const wall = quantity<Dimension>("wallThickness");
  const neck = scaled(0.5, quantity<Dimension>("neckDiameter"));
  const mouth = difference<Dimension>(neck, wall);
  const shoulder = quantity<Dimension>("shoulderHeight");
  const neckHeight = quantity<Dimension>("neckHeight");
  const top = sum<Dimension>(height, shoulder);
  // The strainer half way up its shoulder.
  const waist = sum<Dimension>(
    scaled(1 - made.shoulderTurn, tin),
    scaled(made.shoulderTurn, neck),
  );
  const circle = (x: Bind, y: Bind, radius: Bind, segments: number) => [
    {
      center: { x, y },
      radii: { x: radius, y: radius },
      from: 0,
      to: 360,
      segments,
    },
  ];
  const drink =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "drink",
          at: {
            part: null,
            offset: { y: sum(top, neckHeight), z: mouth },
            turn: { x: 90 },
          },
        });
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
                mass: "The shaker has a positive mass.",
              }),
            },
            shakerCap: {},
            espressoMachine: {},
            tamper: {},
          },
        },
      },
      // Each row bounds one shell by its own sizes; no two parts are compared.
      constraints: [
        {
          terms: { tinDiameter: 1, neckDiameter: -1 },
          minimum: 0,
          reason: "The strainer narrows to its neck.",
        },
        {
          terms: { baseDiameter: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The tin is hollow down to its floor.",
        },
        {
          terms: { neckDiameter: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The drink pours through the neck.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: { type: "cylinder", radius: difference(base, wall), height: wall },
        color,
        surface: "steel",
      },
      {
        id: "tin",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: base, inner: difference(base, wall) },
            { y: height, outer: tin, inner: difference(tin, wall) },
          ],
        },
        color,
        surface: "steel",
      },
      {
        id: "strainer",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: tin, inner: difference(tin, wall) },
            {
              y: scaled(0.5, shoulder),
              outer: waist,
              inner: difference(waist, wall),
            },
            { y: shoulder, outer: neck, inner: mouth },
          ],
        },
        color,
        surface: "steel",
      },
      {
        id: "strainerPlate",
        shape: {
          type: "extrusion",
          outer: circle(0, 0, mouth, 32),
          holes: made.holeRows.flatMap((x) =>
            made.holeRows.map((y) =>
              circle(scaled(x, mouth), scaled(y, mouth), scaled(made.hole, mouth), 8),
            ),
          ),
          depth: wall,
        },
        color,
        surface: "steel",
      },
      {
        id: "neck",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: neck, inner: mouth },
            { y: neckHeight, outer: neck, inner: mouth },
          ],
        },
        color,
        surface: "steel",
      },
      ...(drink?.parts ?? []),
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
      ...(drink?.connections ?? []),
    ],
    ...(drink && { outputs: drink.outputs, rig: { channels: drink.channels } }),
    sites: touching([
      {
        id: "tinGrip",
        symmetry: "round",
        at: {
          part: null,
          offset: { y: scaled(0.5, height) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: sum(base, tin),
        length: height,
      },
      {
        id: "capSeat",
        at: { part: null, offset: { y: top } },
      },
      {
        id: "strainerTop",
        at: { part: null, offset: { y: sum(top, wall) } },
        width: scaled(2, mouth),
        depth: scaled(2, mouth),
      },
      {
        id: "mouth",
        at: { part: "neck", align: { y: "max" } },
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
type Affordance = AutoMovieArchetypeBarHospitality.Affordance;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
