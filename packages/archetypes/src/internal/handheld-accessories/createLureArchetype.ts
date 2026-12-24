import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLure } from "../../models/props/equipment/AutoMovieArchetypeLure";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { boxPart } from "../device-parts/boxPart";
import { LURE_UNITS } from "./LURE_UNITS";
import { declareTrebleHook } from "./declareTrebleHook";

type Dimension = AutoMovieArchetypeLure.Dimension;

/** The plug's section from tail to nose, in shares of length and half thickness. */
const BODY: readonly (readonly [along: number, out: number])[] = [
  [0, 0.25],
  [0.15, 0.8],
  [0.45, 1],
  [0.8, 0.75],
  [1, 0.3],
];

/**
 * A small fishing plug along `+Z`, centred on the origin: a tapered body with a
 * diving lip under its nose, which the line ties to, and two treble hooks.
 */
export function createLureArchetype(
  params: AutoMovieArchetypeLure.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLure.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const length = quantity<Dimension>("length");
  const thickness = quantity<Dimension>("thickness");
  const hooks = [
    declareTrebleHook("frontHook", {
      y: scaled(-0.45, thickness),
      z: scaled(0.1, length),
    }),
    declareTrebleHook("rearHook", {
      y: scaled(-0.35, thickness),
      z: scaled(-0.36, length),
    }),
  ];
  return {
    type: "model",
    id: id ?? "lure",
    location,
    name: "lure",
    draw: authoredDraw<Dimension>(
      "lure",
      LURE_UNITS,
      fixed,
      seed,
      undefined,
      undefined,
      openLaws<Dimension>(fixed, {
        lip: scaled(0.9, thickness),
        hook: scaled(0.35, length),
        wire: scaled(0.1, thickness),
      }),
    ),
    parts: [
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 24,
          stations: BODY.map(([along, out]) => ({
            y: scaled<Dimension>(along, length),
            outer: scaled<Dimension>(0.5 * out, thickness),
          })),
        },
        color: "#c0c4c8",
      },
      boxPart<Dimension>(
        "lip",
        scaled(0.8, thickness),
        quantity("lip"),
        quantity("wire"),
        "#dfe9ee",
      ),
      ...hooks.flatMap((hook) => hook.parts),
    ],
    repeats: hooks.flatMap((hook) => hook.repeats),
    connections: [
      {
        parent: { part: null, turn: { x: 90 } },
        child: { part: "body", align: { y: "center" } },
      },
      {
        parent: { part: null, offset: { z: scaled(0.5, length) } },
        child: { part: "lip", align: { y: "max", z: "max" } },
      },
    ],
    joints: hooks.flatMap((hook) => hook.joints),
    sites: touching([
      {
        id: "eye",
        kind: "socket",
        at: {
          part: "body",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
