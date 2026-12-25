import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { circleOutline } from "../device-parts/circleOutline";
import { paintedMark } from "../device-parts/paintedMark";
import { DIE } from "./DIE";
import { DIE_COLORS } from "./DIE_COLORS";
import { declareTabletopSites } from "./declareTabletopSites";

type Dimension = AutoMovieArchetypeDie.Dimension;

/**
 * The number on each side. Opposite sides add to seven, and one, two and three
 * run counterclockwise about the corner they share.
 */
const NUMBERS = [
  ["top", 1],
  ["front", 2],
  ["left", 3],
  ["right", 4],
  ["back", 5],
  ["underside", 6],
] as const;

/** Where the pips of each number stand, in pip spacings from the middle. */
const PIPS: Readonly<
  Record<1 | 2 | 3 | 4 | 5 | 6, readonly (readonly [number, number])[]>
> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
    [0, 0],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

/** A six-sided plastic die resting on one face. */
export function createDieArchetype(
  params: AutoMovieArchetypeDie.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDie.Affordance, Dimension> {
  const side = quantity<Dimension>("side");
  const spacing = quantity<Dimension>("pipSpacing");
  const fixed = { side: DIE.side, ...params.fixed, mass: params.mass };
  const colors = { ...DIE_COLORS, ...params.colors };
  const pips = NUMBERS.flatMap(([face, number]) =>
    PIPS[number].map(([x, y], index) =>
      paintedMark<Dimension>(
        `pip-${number}-${index + 1}`,
        "cube",
        face,
        circleOutline<Dimension>(scaled(0.5, quantity("pip")), {
          x: scaled(x, spacing),
          y: scaled(y, spacing),
        }),
        colors.pips,
      ),
    ),
  );
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "die",
    name: "die",
    draw: authoredDraw<Dimension>(
      "die",
      { side: "m", edge: "m", pip: "m", pipSpacing: "m", mass: "kg" },
      fixed,
      undefined,
      // Both divide the side: from a face's middle one spacing, half a pip and
      // the bevel, and within a spacing one pip.
      [
        {
          terms: { side: 0.5, edge: -1, pipSpacing: -1, pip: -0.5 },
          minimum: 0,
          reason: "The pips lie on the flat of a face.",
        },
        {
          terms: { pipSpacing: 1, pip: -1 },
          minimum: 0,
          reason: "Neighbouring pips stand apart.",
        },
      ],
      undefined,
      {
        edge: scaled(DIE.edge, side),
        pip: scaled(DIE.pip, side),
        pipSpacing: scaled(DIE.pipSpacing, side),
      },
    ),
    parts: [
      bevelledBlock<Dimension>(
        "cube",
        { x: side, y: side, z: side },
        quantity("edge"),
        colors.body,
      ),
      ...pips.map((pip) => pip.part),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cube", align: { y: "min" } },
      },
      ...pips.map((pip) => pip.connection),
    ],
    sites: touching(declareTabletopSites<Dimension>("cube", side)),
    physics: { mass: quantity("mass"), material: "plastic" },
  };
}
