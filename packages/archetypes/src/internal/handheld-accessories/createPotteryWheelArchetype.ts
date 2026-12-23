import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePotteryWheel } from "../../models/props/household/AutoMovieArchetypePotteryWheel";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { authoredDraw } from "../device-parts/authoredDraw";
import { roundPart } from "../device-parts/roundPart";
import { POTTERY_WHEEL_SIZE } from "./POTTERY_WHEEL_SIZE";

type Dimension = AutoMovieArchetypePotteryWheel.Dimension;

const CLAY: string = "#9c6b4a";

/**
 * A wheel head turning on a column, with a centred clay form whose wall rises.
 *
 * The column leaves room for a seated potter's legs on both sides.
 */
export function createPotteryWheelArchetype(
  params: AutoMovieArchetypePotteryWheel.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePotteryWheel.Affordance, Dimension> {
  const clay = quantity<Dimension>("clay");
  const headThickness = quantity<Dimension>("headThickness");
  const rising = difference<Dimension>(quantity("start"), quantity("floor"));
  const bore = difference<Dimension>(clay, quantity("wall"));
  const stand = { part: "stand", align: { y: "max" } } as const;
  const lump = { part: "lump", align: { y: "max" } } as const;
  const rim = { part: "wall", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "potteryWheel",
    name: "potter's wheel",
    draw: authoredDraw<Dimension>(
      "potteryWheel",
      {
        height: "m",
        head: "m",
        headThickness: "m",
        column: "m",
        clay: "m",
        floor: "m",
        wall: "m",
        start: "m",
        rise: "m",
        mark: "m",
        mass: "kg",
      },
      { ...POTTERY_WHEEL_SIZE, ...params.fixed },
      undefined,
      // @todo Waits for geometry's relation between named parts and sites of a
      //   model: keep apart, lie inside, rest on. Then that relation replaces
      //   these rows.
      [
        {
          terms: { height: 1, headThickness: -1 },
          minimum: 0,
          reason: "The column carries the head above the floor.",
        },
        {
          terms: { head: 1, column: -1 },
          minimum: 0,
          reason: "The head covers its column.",
        },
        {
          terms: { head: 0.5, clay: -1 },
          minimum: 0,
          reason: "The clay stands on the head.",
        },
        {
          terms: { clay: 1, wall: -1 },
          minimum: 0,
          reason: "The clay is open inside its wall.",
        },
        {
          terms: { start: 1, floor: -1 },
          minimum: 0,
          reason: "The wall stands up from the clay's floor.",
        },
        {
          terms: { head: 0.5, mark: -1 },
          minimum: 0,
          reason: "The mark lies on the head.",
        },
      ],
    ),
    parts: [
      roundPart<Dimension>(
        "stand",
        scaled(0.5, quantity("column")),
        difference(quantity("height"), headThickness),
        "#5b6168",
      ),
      roundPart<Dimension>(
        "head",
        scaled(0.5, quantity("head")),
        headThickness,
        "#8a8f94",
      ),
      roundPart<Dimension>("lump", clay, quantity("floor"), CLAY),
      roundPart<Dimension>("wall", clay, rising, CLAY, bore),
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
        at: { ...stand, offset: { y: headThickness } },
        carries: ["head"],
      },
      // @todo Waits for the engine's clay that yields under the hands. Then the
      //   wall grows taller and thinner out of its floor, and this slide, which
      //   lifts it off that floor whole, goes.
      {
        id: "raise",
        kind: "slider",
        at: {
          ...lump,
          offset: { y: rising },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity("rise"),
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
          offset: { z: bore },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "mark",
        kind: "socket",
        at: {
          part: "head",
          align: { y: "max" },
          offset: { z: quantity("mark") },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
