import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelForming,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeClayWorkpiece } from "../../models/props/household/AutoMovieArchetypeClayWorkpiece";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { CLAY_COLOR } from "./CLAY_COLOR";
import { CLAY_WORKPIECE_OPTIONS } from "./CLAY_WORKPIECE_OPTIONS";
import { CLAY_WORKPIECE_PROFILES } from "./CLAY_WORKPIECE_PROFILES";
import { CLAY_WORKPIECE_UNITS } from "./CLAY_WORKPIECE_UNITS";
import { clayForm } from "./clayForm";

/**
 * One lump of clay at one stage of throwing, and the stages it is worked into after
 * that, which the channel `worked` counts from 0.
 *
 * Every stage has the same parts, rows and places. A solid mound is the vessel whose
 * hollow is a pin's width.
 */
export function createClayWorkpieceArchetype(
  params: AutoMovieArchetypeClayWorkpiece.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const {
    kind,
    location,
    id,
    profile,
    color = CLAY_COLOR,
    later = [],
    ...fixed
  } = params;
  const own = { ...CLAY_WORKPIECE_PROFILES[kind], ...profile };
  const form = clayForm((dimension) => ({ dimension }), own);
  const worked = later.map((stage) =>
    clayForm((dimension) => stage[dimension], {
      ...CLAY_WORKPIECE_PROFILES[stage.kind],
      ...stage.profile,
    }),
  );
  const forming = (part: "floor" | "wall"): Node<IAutoMovieModelForming> => ({
    id: `${part}Worked`,
    part,
    by: { of: "worked" },
    rows: [
      { at: 0 },
      ...worked.map((stage, index) => ({
        at: index + 1,
        shape: stage[part],
        // The hands go with the wall that they work.
        ...(part === "floor"
          ? {}
          : {
              sites: Object.entries(stage.places).map(([site, offset]) => ({
                site,
                at: { part: null, offset },
              })),
            }),
      })),
    ],
  });
  const base = { dimension: "baseDiameter" } as const;
  const rim = { dimension: "rimDiameter" } as const;
  const mouth = { dimension: "mouthDiameter" } as const;

  const side = (
    name: "outerWallLeft" | "outerWallRight",
    sign: 1 | -1,
  ): Node<IAutoMovieModelSite<Affordance>> => ({
    id: name,
    direction: "normal",
    symmetry: "none",
    at: {
      part: null,
      offset: form.places[name],
      facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
    },
  });

  return {
    type: "model",
    location,
    id: id ?? "clayWorkpiece",
    name: "clay",
    draw: {
      family: "clayWorkpiece",
      units: CLAY_WORKPIECE_UNITS,
      seed,
      fixed,
      choices: { kind: { value: kind, options: CLAY_WORKPIECE_OPTIONS } },
      constraints: [
        {
          terms: { baseDiameter: 1, floorDiameter: -1 },
          minimum: 0,
          reason: "The clay stands round the floor of its hollow.",
        },
        {
          terms: { bellyDiameter: 1, hollowDiameter: -1 },
          minimum: 0,
          reason: "The clay stands round its hollow.",
        },
        {
          terms: { rimDiameter: 1, mouthDiameter: -1 },
          minimum: 0,
          reason: "The rim runs round the mouth.",
        },
        {
          terms: { bellyDiameter: 1, baseDiameter: -1 },
          minimum: 0,
          reason: "The clay leans out from its base to its belly.",
        },
        {
          terms: { bellyDiameter: 1, rimDiameter: -1 },
          minimum: 0,
          reason: "The clay is widest at its belly, not at its rim.",
        },
        {
          terms: { height: 1, floorThickness: -1 },
          minimum: 0,
          reason: "The wall rises from the floor to the rim.",
        },
      ],
    },
    parts: [
      {
        id: "floor",
        shape: form.floor,
        color,
      },
      {
        id: "wall",
        shape: form.wall,
        color,
      },
    ],
    ...(later.length === 0
      ? {}
      : {
          formings: [forming("floor"), forming("wall")],
          rig: {
            channels: [
              { id: "worked", unit: "1", range: { least: 0, most: later.length }, rest: 0 },
            ],
          },
        }),
    sites: touching([
      {
        id: "baseMount",
        direction: "normal",
        symmetry: "round",
        at: {
          part: "floor",
          align: { y: "min" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: base,
        depth: base,
      },
      side("outerWallLeft", 1),
      side("outerWallRight", -1),
      {
        id: "innerFloor",
        direction: "normal",
        symmetry: "round",
        at: { part: "floor", align: { y: "max" } },
        width: { dimension: "floorDiameter" },
        depth: { dimension: "floorDiameter" },
      },
      {
        id: "innerRim",
        direction: "normal",
        symmetry: "none",
        at: {
          part: null,
          offset: form.places.innerRim,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "rimTop",
        direction: "normal",
        symmetry: "none",
        at: {
          part: null,
          offset: form.places.rimTop,
        },
        width: scaled(0.5 - own.round, difference(rim, mouth)),
      },
    ]),
    stands: true,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
type Affordance = AutoMovieArchetypeClayWorkpiece.Affordance;
type Dimension = AutoMovieArchetypeClayWorkpiece.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
