import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { CHOPSTICKS_SIZE } from "./CHOPSTICKS_SIZE";

type Dimension = AutoMovieArchetypeChopsticks.Dimension;
type Kind = AutoMovieArchetypeChopsticks.Kind;

const WOOD: string = "#a0743c";

/** What both kinds have; only a pair opens. */
const STICK = ["length", "diameter", "hold", "gripLength", "mass"] as const;
const KINDS: Readonly<Record<Kind, readonly Dimension[]>> = {
  pair: [...STICK, "spread"],
  single: STICK,
};

/**
 * Two equal wooden sticks as a hand holds them, the lower along `+Z` and the
 * upper turned half the spread above it, or one of them lying by itself.
 *
 * The closed tips meet at the end of the sticks' rounded stems, one radius
 * inside their length.
 */
export function createChopsticksArchetype(
  params: AutoMovieArchetypeChopsticks.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeChopsticks.Affordance, Dimension> {
  const { spread: opening, mass, ...stick } = CHOPSTICKS_SIZE;
  const kind: Kind = params.kind ?? "pair";
  const pair: boolean = kind === "pair";
  const fixed: Partial<Record<Dimension, number>> = {
    ...stick,
    // One stick weighs half the pair.
    ...(pair ? { spread: opening, mass } : { mass: 0.5 * mass }),
    ...params.fixed,
  };
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("diameter");
  const hold = quantity<Dimension>("hold");
  const spread = quantity<Dimension>("spread");
  const gripLength = quantity<Dimension>("gripLength");
  const radius = scaled<Dimension>(0.5, diameter);
  const tip = difference<Dimension>(length, radius);
  const pivot = difference<Dimension>(hold, scaled(0.5, length));
  // The pair lies about the lower stick's axis, a single one on the floor.
  const axis = pair ? 0 : radius;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "chopsticks",
    name: pair ? "chopsticks" : "chopstick",
    draw: authoredKindDraw<Dimension, Kind>(
      "chopsticks",
      {
        length: "m",
        diameter: "m",
        hold: "m",
        gripLength: "m",
        spread: "degrees",
        mass: "kg",
      },
      KINDS,
      kind,
      fixed,
      undefined,
      // Both divide the stick's length: half the grip before the hold, half
      // behind it, and the rounded tip.
      [
        {
          terms: { length: 1, hold: -1, gripLength: -0.5, diameter: -0.5 },
          minimum: 0,
          reason: "The hold ends before the tips.",
        },
        {
          terms: { hold: 1, gripLength: -0.5 },
          minimum: 0,
          reason: "The hold begins on the stick.",
        },
      ],
      undefined,
      openLaws<Dimension>(fixed, { hold: scaled<Dimension>(1 / 3, length) }),
    ),
    parts: [
      {
        id: "lower",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { y: axis } },
          to: { part: null, offset: { y: axis, z: length } },
        },
        color: WOOD,
      },
      ...(pair
        ? [
            {
              id: "upper",
              shape: { type: "cylinder", radius, height: length },
              color: WOOD,
            } as const,
          ]
        : []),
    ],
    connections: pair
      ? [
          {
            // Back from the closed tips to the hold, then open to rest.
            parent: {
              part: null,
              offset: { x: diameter, z: tip },
              turn: { x: scaled(0.5, spread) },
              reach: { z: difference(hold, tip) },
            },
            child: {
              part: "upper",
              offset: { y: pivot },
              turn: { x: difference(spread, 90) },
            },
          },
        ]
      : [],
    // @todo Waits for the engine to hold two props in one hand. Then a hand
    //   takes two single sticks, and the thumb's hold is this hinge.
    joints: pair
      ? [
          {
            id: "pinch",
            kind: "hinge",
            at: {
              part: "upper",
              offset: { y: pivot },
              facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
            },
            travel: spread,
            carries: ["upper"],
            rides: null,
          },
        ]
      : [],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: sum<Dimension>(axis, radius), z: hold },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "precision",
        aperture: scaled<Dimension>(pair ? 3 : 1, diameter),
        length: gripLength,
      },
      ...(pair
        ? [
            {
              // The index pad presses the upper stick ahead of the thumb fulcrum at
              // the front of the grip span, on its side away from the lower stick, so
              // rotating the pinch hinge moves it along a non-zero lever arc.
              id: "index",
              kind: "surface",
              at: {
                part: "upper",
                align: { x: "max" },
                offset: { y: sum<Dimension>(pivot, scaled(0.5, gripLength)) },
                facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
              },
            } as const,
          ]
        : []),
      {
        id: "tips",
        kind: "socket",
        at: {
          part: null,
          offset: { x: pair ? radius : 0, y: axis, z: tip },
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
