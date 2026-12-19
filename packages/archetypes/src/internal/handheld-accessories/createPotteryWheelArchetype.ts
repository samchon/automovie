import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { POTTERY_WHEEL_SIZE } from "./POTTERY_WHEEL_SIZE";

/** The wheel head's thickness and the clay's solid foot, metres. */
const LAYER: number = 0.03;

const CLAY: string = "#9c6b4a";

/**
 * A wheel head turning on a column, with a centred clay form whose wall rises.
 *
 * The column leaves room for a seated potter's legs on both sides.
 */
export function createPotteryWheelArchetype(
  params: AutoMovieArchetypePotteryWheel.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypePotteryWheel.Affordance,
  AutoMovieArchetypePotteryWheel.Dimension
> {
  const { height, head, clay, wall, start, rise, mass } = POTTERY_WHEEL_SIZE;
  const stand = { part: "stand", align: { y: "max" } } as const;
  const lump = { part: "lump", align: { y: "max" } } as const;
  const rim = { part: "wall", align: { y: "max" } } as const;
  const rising: number = combine([1, start], [-1, LAYER]);
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id,
      name: "potter's wheel",
      dimensions: {
        family: "potteryWheel",
        values: { height, clay, rise, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { height: "m", clay: "m", rise: "m", mass: "kg" },
      },
      parts: [
        {
          id: "stand",
          shape: {
            type: "cylinder",
            radius: 0.06,
            height: combine([1, height], [-1, LAYER]),
          },
          color: "#5b6168",
        },
        {
          id: "head",
          shape: {
            type: "cylinder",
            radius: combine([0.5, head]),
            height: LAYER,
          },
          color: "#8a8f94",
        },
        {
          id: "lump",
          shape: { type: "cylinder", radius: clay, height: LAYER },
          color: CLAY,
        },
        {
          id: "wall",
          shape: { type: "cylinder", radius: clay, height: rising },
          color: CLAY,
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "stand", align: { y: "min" } },
        },
        { parent: stand, child: { part: "head", align: { y: "min" } } },
        {
          parent: { part: "head", align: { y: "max" } },
          child: { part: "lump", align: { y: "min" } },
        },
        { parent: lump, child: { part: "wall", align: { y: "min" } } },
      ],
      joints: [
        {
          id: "head",
          kind: "crank",
          at: { ...stand, offset: { y: LAYER } },
          carries: ["head"],
        },
        {
          id: "raise",
          kind: "slider",
          at: {
            ...lump,
            offset: { y: rising },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
          },
          travel: rise,
          carries: ["wall"],
        },
      ],
      sites: [
        {
          id: "outside",
          kind: "socket",
          at: {
            ...rim,
            offset: { z: clay },
            facing: { out: { x: 0, y: 0, z: 1 } },
          },
        },
        {
          id: "inside",
          kind: "socket",
          at: {
            ...rim,
            offset: { z: combine([1, clay], [-1, wall]) },
            facing: { out: { x: 0, y: 0, z: -1 } },
          },
        },
      ],
      physics: { mass, material: "steel" },
    }),
  );
}
