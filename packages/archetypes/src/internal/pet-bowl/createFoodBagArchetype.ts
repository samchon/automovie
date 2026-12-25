import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { contentsOf } from "../vessel-contents/contentsOf";
import { streamOf } from "../vessel-contents/streamOf";
import { sheetOf } from "../yielding-parts/sheetOf";
import { PET_BOWL_COLORS } from "./PET_BOWL_COLORS";
import { PET_BOWL_OPTIONS } from "./PET_BOWL_OPTIONS";
import { PET_BOWL_UNITS } from "./PET_BOWL_UNITS";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Estimated density of dry food as it lies, kilograms per cubic metre. */
const FOOD: number = 400;

/** Estimated slope at which dry food still lies, degrees. */
const REPOSE: number = 35;

/**
 * An open bag of four walls on a floor, filled to a level with food. Walls of a
 * measured `sheet` yield between the floor and the bag's grip and mouth. The food
 * slides level as the bag tilts, and the channel `filling` pours it out with its
 * weight. A stated `stream` falls over the front. Food whose `squeeze` was measured gives
 * way in place.
 */
export function createFoodBagArchetype(
  params: AutoMovieArchetypePetBowl.IFoodBagParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePetBowl.Affordance, Dimension> {
  const { kind: _kind, location, id, colors, foodDensity = FOOD, repose = REPOSE, squeeze, stream, sheet, ...fixed } = params;
  const { bag, food } = { ...PET_BOWL_COLORS.foodBag, ...colors };
  const film = { color: bag };
  const walls = sheetOf(sheet, "y", ["bagGrip", "mouth", "foodTop"]);
  const width = { dimension: "bagWidth" } as const;
  const depth = { dimension: "bagDepth" } as const;
  const height = { dimension: "bagHeight" } as const;
  const wall = { dimension: "wallThickness" } as const;
  const within = (size: typeof width | typeof depth) =>
    difference<Dimension>(size, scaled(2, wall));
  const rise = difference<Dimension>(height, wall);
  const fill = { dimension: "fill" } as const;
  /** What the food weighs in the bag. */
  const heap = scaled<Dimension>(foodDensity, {
    operator: "*",
    left: fill,
    right: { operator: "*", left: within(width), right: within(depth) },
  });
  const side = (name: string, x: "min" | "max") => ({
    id: name,
    size: [wall, rise, depth] as const,
    on: { part: "floor", align: { x, y: "max" as const } },
    by: { x, y: "min" as const },
    ...film,
    ...walls,
  });
  const face = (name: string, z: "min" | "max") => ({
    id: name,
    size: [within(width), rise, wall] as const,
    on: { part: "floor", align: { y: "max" as const, z } },
    by: { y: "min" as const, z },
    ...film,
    ...walls,
  });
  const boxes = declareBoxes<Dimension>([
    {
      id: "floor",
      size: [width, wall, depth],
      on: { part: null },
      by: { y: "min" },
      ...film,
    },
    side("leftWall", "max"),
    side("rightWall", "min"),
    face("frontWall", "max"),
    face("backWall", "min"),
    ...(squeeze === undefined
      ? []
      : [
          {
            id: "food",
            size: [within(width), fill, within(depth)] as const,
            on: { part: "floor", align: { y: "max" as const } },
            by: { y: "min" as const },
            mass: heap,
            color: food,
            yields: squeeze,
          },
        ]),
  ]);
  const contents =
    squeeze === undefined
      ? contentsOf<Dimension>({
          id: "foodRoom",
          shape: { type: "box", width: within(width), height: rise, depth: within(depth) },
          color: food,
          on: { part: "floor", align: { y: "max" } },
          share: { operator: "/", left: fill, right: rise },
          repose,
          density: foodDensity,
        })
      : null;
  const falling =
    stream === undefined
      ? null
      : streamOf<Dimension>({
          ...stream,
          id: "stream",
          color: food,
          at: { part: "frontWall", align: { y: "max" }, turn: { x: 90 } },
        });
  return {
    type: "model",
    location,
    id: id ?? "petBowl",
    name: "bag of pet food",
    draw: {
      family: "petBowl",
      units: PET_BOWL_UNITS,
      seed,
      fixed,
      choices: { kind: { value: "foodBag", options: PET_BOWL_OPTIONS } },
      constraints: [
        {
          terms: { bagHeight: 1, fill: -1, wallThickness: -1 },
          minimum: 0,
          reason: "The food lies below the open top.",
        },
        {
          terms: { bagDepth: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The walls leave room between the bag's front and back.",
        },
        {
          terms: { bagWidth: 1, wallThickness: -2 },
          minimum: 0,
          reason: "The walls leave room between the bag's sides.",
        },
      ],
    },
    parts: [
      ...boxes.parts,
      ...(contents?.parts ?? []),
      ...(falling?.parts ?? []),
    ],
    connections: [
      ...boxes.connections,
      ...(contents?.connections ?? []),
      ...(falling?.connections ?? []),
    ],
    outputs: [...(contents?.outputs ?? []), ...(falling?.outputs ?? [])],
    rig: {
      channels: [
        ...(contents?.rig.channels ?? []),
        ...(falling?.channels ?? []),
      ],
    },
    sites: touching([
      {
        id: "bagGrip",
        symmetry: "none",
        at: {
          part: "leftWall",
          align: { x: "max", y: "center" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: depth,
        length: rise,
      },
      {
        id: "mouth",
        at: { part: "frontWall", align: { y: "max" } },
      },
      {
        id: "foodTop",
        at: { part: "floor", align: { y: "max" }, offset: { y: fill } },
        width: within(width),
        depth: within(depth),
      },
    ]),
    stands: true,
    physics: {
      mass:
        squeeze === undefined
          ? { dimension: "mass" }
          : sum<Dimension>({ dimension: "mass" }, heap),
      material: "plastic",
    },
  };
}
