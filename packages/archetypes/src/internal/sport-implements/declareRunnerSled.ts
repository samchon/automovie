import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

/**
 * Two steel runners that curl up at the front, three knees on each, the birch
 * deck on the knees and the steering bar on the curls, turning about its middle.
 */
export function declareRunnerSled(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeRunnerSled.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRunnerSled.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const height = quantity<Dimension>("height");
  const inset = quantity<Dimension>("inset");
  const seat = quantity<Dimension>("seat");
  const deckThickness = quantity<Dimension>("deckThickness");
  const runnerWidth = quantity<Dimension>("runnerWidth");
  const runnerHeight = quantity<Dimension>("runnerHeight");
  const run = difference(length, quantity<Dimension>("nose"));
  const out = scaled(0.5, run);
  const reach = difference(out, quantity<Dimension>("kneeInset"));
  // Each runner stands an inset in from a side of the deck.
  const sides = [
    { name: "left", end: "max", in: -1 },
    { name: "right", end: "min", in: 1 },
  ] as const;
  const knees = sides.flatMap(({ name }) =>
    (
      [
        { at: "Rear", z: scaled(-1, reach) },
        { at: "Middle", z: 0 },
        { at: "Front", z: reach },
      ] as const
    ).map(({ at, z }) => ({
      name: `${name}Knee${at}`,
      runner: `${name}Runner`,
      z,
    })),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "runnerSled",
    name: params.model ? `runner sled ${params.model}` : "runner sled",
    draw,
    parts: [
      ...sides.flatMap(({ name, end, in: inward }) => [
        {
          id: `${name}Runner`,
          color: RED,
          surface: "steel" as const,
          shape: {
            type: "box" as const,
            width: runnerWidth,
            height: runnerHeight,
            depth: run,
          },
        },
        {
          id: `${name}Curl`,
          color: RED,
          surface: "steel" as const,
          shape: {
            type: "strut" as const,
            radius: scaled(0.5, runnerWidth),
            from: { part: `${name}Runner`, align: { z: "max" as const } },
            to: {
              part: "steeringBar",
              align: { x: end, y: "min" as const },
              offset: { x: scaled(inward, inset) },
            },
          },
        },
      ]),
      ...knees.map(({ name }) => ({
        id: name,
        color: RED,
        shape: {
          type: "box" as const,
          width: runnerWidth,
          height: difference(height, sum(deckThickness, runnerHeight)),
          depth: quantity<Dimension>("kneeLength"),
        },
      })),
      {
        id: "deck",
        color: BIRCH,
        surface: "wood",
        shape: { type: "box", width, height: deckThickness, depth: run },
      },
      {
        id: "steeringBar",
        color: BIRCH,
        surface: "wood",
        shape: {
          type: "box",
          width,
          height: deckThickness,
          depth: quantity<Dimension>("barDepth"),
        },
      },
    ],
    connections: [
      ...sides.map(({ name, end, in: inward }) => ({
        parent: {
          part: "deck",
          align: { x: end, y: "max" as const },
          offset: { x: scaled(inward, inset), y: scaled(-1, height) },
        },
        child: { part: `${name}Runner`, align: { y: "min" as const } },
      })),
      ...knees.map(({ name, runner, z }) => ({
        parent: {
          part: runner,
          align: { y: "max" as const },
          offset: { z },
        },
        child: { part: name, align: { y: "min" as const } },
      })),
      {
        parent: { part: null, offset: { y: height, z: scaled(-0.5, length) } },
        child: { part: "deck", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: height, z: scaled(0.5, length) } },
        child: { part: "steeringBar", align: { y: "max", z: "max" } },
      },
    ],
    joints: [
      // @todo The bar bends both runners, and their curve steers the sled. The
      // engine has no beam that yields, so the bar turns on curls that stay.
      {
        id: "steering",
        kind: "knob",
        at: { part: "steeringBar" },
        travel: quantity<Dimension>("steer"),
        reverse: quantity<Dimension>("steer"),
        carries: ["steeringBar"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "deck",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width,
        depth: run,
      },
      ...sides.flatMap(({ name, end, in: inward }) => [
        {
          id: `${name}Rail` as const,
          kind: "socket" as const,
          at: {
            part: "deck",
            align: { x: end, y: "max" as const, z: "min" as const },
            offset: { z: seat },
          },
        },
        {
          // A foot's ball pushes the bar forward from behind.
          id: `${name}Foot` as const,
          kind: "ledge" as const,
          at: {
            part: "steeringBar",
            align: { x: end, z: "min" as const },
            offset: { x: scaled(inward, inset) },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 1, y: 0, z: 0 },
            },
          },
          length: scaled(2, inset),
        },
      ]),
    ]),
    relations: [
      { type: "apart", things: ["leftRunner"], from: ["rightRunner"] },
      { type: "apart", things: knees.map(({ name }) => name), from: knees.map((
        { name },
      ) => name) },
      ...sides.map(({ name }) => ({
        type: "on" as const,
        things: knees.filter(({ runner }) => runner === `${name}Runner`).map((
          knee,
        ) => knee.name),
        of: `${name}Runner`,
      })),
      // The deck lies on every knee and holds both rails.
      {
        type: "on",
        things: [
          ...knees.map(({ name }) => name),
          ...sides.map(({ name }) => ({ site: `${name}Rail` as const })),
        ],
        of: "deck",
      },
      { type: "apart", things: ["steeringBar"], from: ["deck"] },
      { type: "on", things: sides.map(({ name }) => ({ site: `${name}Foot` as const })), of: "steeringBar" },
    ],
    physics: { mass: quantity<Dimension>("mass"), material: "wood" },
  };
}

type Dimension = AutoMovieArchetypeRunnerSled.Dimension;
const RED: string = "#b3261e";

const BIRCH: string = "#d8b98a";
