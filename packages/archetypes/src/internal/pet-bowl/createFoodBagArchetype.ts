import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { PET_BOWL_BANDS } from "./PET_BOWL_BANDS";
import { PET_BOWL_OPTIONS } from "./PET_BOWL_OPTIONS";
import { PET_BOWL_UNITS } from "./PET_BOWL_UNITS";

type Dimension = AutoMovieArchetypePetBowl.Dimension;

/** Authored density of dry food beside the bag's film. */
const FOOD: number = 0.45;

const COLORS = { bag: "#c9583a", food: "#7a5230" };

/**
 * A stiff open bag of four walls on a floor, filled with food to a level.
 *
 * @todo The compiler has no thin film that gives under a hand and no loose
 *   filling that pours. A bag of such film replaces the four walls, and such a
 *   filling the block of food.
 */
export function createFoodBagArchetype(
  params: AutoMovieArchetypePetBowl.IFoodBagParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePetBowl.Affordance, Dimension> {
  const { kind: _kind, location, id, colors, foodDensity = FOOD, ...fixed } = params;
  const { bag, food } = { ...COLORS, ...colors };
  const film = { color: bag };
  const width = { dimension: "bagWidth" } as const;
  const depth = { dimension: "bagDepth" } as const;
  const height = { dimension: "bagHeight" } as const;
  const wall = { dimension: "wallThickness" } as const;
  const within = (size: typeof width | typeof depth) =>
    difference<Dimension>(size, scaled(2, wall));
  const rise = difference<Dimension>(height, wall);
  const side = (name: string, x: "min" | "max") => ({
    id: name,
    size: [wall, rise, depth] as const,
    on: { part: "floor", align: { x, y: "max" as const } },
    by: { x, y: "min" as const },
    ...film,
  });
  const face = (name: string, z: "min" | "max") => ({
    id: name,
    size: [within(width), rise, wall] as const,
    on: { part: "floor", align: { y: "max" as const, z } },
    by: { y: "min" as const, z },
    ...film,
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
      bands: PET_BOWL_BANDS.foodBag,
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
    ...declareBoxes<Dimension>([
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
      {
        id: "food",
        size: [within(width), { dimension: "fill" }, within(depth)],
        on: { part: "floor", align: { y: "max" } },
        by: { y: "min" },
        color: food,
        density: foodDensity,
      },
    ]),
    sites: touching([
      {
        id: "bagGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "leftWall",
          align: { x: "max", y: "center" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: depth,
        length: rise,
      },
      {
        id: "mouth",
        kind: "socket",
        at: { part: "frontWall", align: { y: "max" } },
      },
      {
        id: "foodTop",
        kind: "surface",
        direction: "normal",
        at: { part: "food", align: { y: "max" } },
        width: within(width),
        depth: within(depth),
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
