import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChopsticks } from "../../models/props/household/AutoMovieArchetypeChopsticks";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { CHOPSTICKS_COLORS } from "./CHOPSTICKS_COLORS";
import { CHOPSTICKS_SIZE } from "./CHOPSTICKS_SIZE";

type Dimension = AutoMovieArchetypeChopsticks.Dimension;
type Kind = AutoMovieArchetypeChopsticks.Kind;

/** What every kind has; only two sticks open. */
const STICK = ["length", "diameter", "hold", "gripLength", "mass"] as const;
const KINDS: Readonly<
  Record<
    Kind,
    Readonly<{ name: string; sizes: readonly Dimension[] }>
  >
> = {
  pair: { name: "chopsticks", sizes: [...STICK, "spread"] },
  single: { name: "chopstick", sizes: STICK },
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
  const colors = { ...CHOPSTICKS_COLORS, ...params.colors };
  const kind: Kind = params.kind ?? "pair";
  const { name } = KINDS[kind];
  const pair: boolean = kind === "pair";
  const fixed: Partial<Record<Dimension, number>> = {
    ...stick,
    ...(pair ? { spread: opening } : {}),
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
    name,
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
      { pair: KINDS.pair.sizes, single: KINDS.single.sizes },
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
      {
        hold: scaled<Dimension>(quotient<never>(1, 3), length),
        // The estimate weighs both sticks. A stated mass belongs to the chosen kind.
        ...(fixed.mass === undefined ? { mass: scaled<Dimension>(pair ? 1 : 0.5, mass) } : {}),
      },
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
        color: colors.sticks,
      },
      ...(pair
        ? [
            {
              id: "upper",
              shape: { type: "cylinder", radius, height: length },
              color: colors.sticks,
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
    // A pair is one thing in the hand, whose upper stick turns where the thumb
    // holds it.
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
        symmetry: "none",
        at: {
          part: null,
          offset: { y: sum<Dimension>(axis, radius), z: hold },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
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
        at: {
          part: null,
          offset: { x: pair ? radius : 0, y: axis, z: tip },
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
