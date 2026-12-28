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
import { DIE_FACES } from "./DIE_FACES";
import { declareTabletopSites } from "./declareTabletopSites";

type Dimension = AutoMovieArchetypeDie.Dimension;

/** A six-sided plastic die resting on one face. */
export function createDieArchetype(
  params: AutoMovieArchetypeDie.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeDie.Affordance, Dimension> {
  const side = quantity<Dimension>("side");
  const spacing = quantity<Dimension>("pipSpacing");
  const fixed = { side: DIE.side, ...params.fixed, mass: params.mass };
  const colors = { ...DIE_COLORS, ...params.colors };
  const pips = DIE_FACES.flatMap(({ side: face, number, pips: places }) =>
    places.map(([x, y], index) =>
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
