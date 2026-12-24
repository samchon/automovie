import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { LARIAT_SEGMENTS } from "./LARIAT_SEGMENTS";

/**
 * A loop, the hondo it runs through at its +Z point, the spoke to the swinging
 * hand and, beyond the hand, the rest of the rope wound in coils.
 *
 * The hondo is an eye of the same rope standing across the loop, and the loop
 * lies in it: on the floor at its far side, and one rope's thickness higher where
 * it passes over the eye's lower strand.
 *
 * @todo Waits for a rope that hangs limp and runs through an eye. Then the loop
 *   opens and closes through the hondo, and the spoke and coils follow the hands.
 */
export function declareLariat(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeLariat.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  Dimension
> {
  const diameter = quantity<Dimension>("diameter");
  const loop = quantity<Dimension>("loop");
  const slack = quantity<Dimension>("slack");
  const coilRadius = quantity<Dimension>("coilRadius");
  const holdLength = quantity<Dimension>("holdLength");
  const rope: string = "#c9b48a";
  const radius = scaled(0.5, diameter);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "lariat",
    name: "lariat",
    draw,
    parts: [
      {
        id: "loop",
        color: rope,
        shape: {
          type: "torus",
          radius: scaled(0.5, loop),
          tube: radius,
          segments: LARIAT_SEGMENTS,
        },
      },
      {
        id: "hondo",
        color: "#b09a70",
        shape: {
          type: "torus",
          radius: scaled(0.5, difference(quantity<Dimension>("hondoLength"), diameter)),
          tube: radius,
          segments: LARIAT_SEGMENTS,
        },
      },
      {
        id: "spoke",
        color: rope,
        shape: {
          type: "strut",
          radius,
          // Off the eye's far side and down to the floor at the hand.
          from: { part: "hondo", align: { z: "max" }, axes: "model" },
          to: {
            part: null,
            offset: {
              y: radius,
              z: sum(
                scaled(0.5, sum(loop, quantity<Dimension>("hondoLength"))),
                quantity<Dimension>("spoke"),
              ),
            },
          },
        },
      },
      {
        // The tail, wound in whole turns that lie one on another.
        id: "coil",
        color: rope,
        shape: {
          type: "torus",
          radius: coilRadius,
          tube: radius,
          segments: LARIAT_SEGMENTS,
          winds: {
            turns: params.turns,
            length: quantity<Dimension>("length"),
            after: ["loop", "hondo", "spoke"],
          },
        },
      },
    ],
    connections: [
      {
        // Its middle stands half a rope's thickness above the far side's.
        parent: {
          part: null,
          offset: { y: diameter },
          facing: {
            out: { x: 0, y: loop, z: scaled(-1, diameter) },
            along: { x: 1, y: 0, z: 0 },
          },
        },
        child: { part: "loop" },
      },
      {
        // The eye's own axis lies along X, so its own +X points down.
        parent: {
          part: null,
          offset: { z: scaled(0.5, loop) },
          turn: { z: -90 },
        },
        child: { part: "hondo", align: { x: "max" } },
      },
      {
        parent: {
          part: null,
          offset: {
            z: sum(
              sum(
                scaled(0.5, sum(loop, quantity<Dimension>("hondoLength"))),
                quantity<Dimension>("spoke"),
              ),
              sum(slack, coilRadius),
            ),
          },
        },
        child: { part: "coil", align: { y: "min" } },
      },
    ],
    sites: touching([
      {
        id: "spoke",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "spoke",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        // Loop and spoke together.
        aperture: scaled(2, diameter),
        length: holdLength,
      },
      {
        id: "coils",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "coil",
          align: { z: "min" },
        },
        grip: "power",
        aperture: scaled(params.turns, diameter),
        length: holdLength,
      },
      {
        id: "hondo",
        kind: "surface",
        direction: "along",
        at: {
          part: "hondo",
          align: { z: "min" },
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
      },
      {
        id: "loop",
        kind: "surface",
        direction: "normal",
        at: { part: "loop" },
        width: loop,
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "fabric" },
  };
}

type Dimension = AutoMovieArchetypeLariat.Dimension;
