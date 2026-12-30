import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSandbag } from "../../models/architecture/structure/AutoMovieArchetypeSandbag";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { optionalLimit } from "../authored-measures/optionalLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { OBSTACLE_BANDS } from "../outdoor-structures/OBSTACLE_BANDS";
import { SANDBAG_STACK } from "../outdoor-structures/SANDBAG_STACK";
import type { ObstacleDimension } from "./ObstacleDimension";
import { declareSandbag } from "./declareSandbag";
import { fixtureDrawObstacle } from "./fixtureDrawObstacle";

/** Declare a filled sandbag, one of a published stack where its author says nothing. */
export function createSandbagArchetype(
  params: AutoMovieArchetypeSandbag.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSandbag.Affordance, Dimension> {
  return declareSandbag(params, {
    family: "obstacle",
    units: fixtureDrawObstacle,
    seed,
    fixed: pickSizes<Dimension, number>(params, Object.keys(fixtureDrawObstacle) as Dimension[]),
    bands: OBSTACLE_BANDS.sandbag,
    limits: {
      height: authoredLimit("m", "The bag has a height."),
      width: authoredLimit("m", "The bag has a width."),
      edge: authoredLimit("m", "The bag's long edges are cut back."),
      sag: optionalLimit("m", "The bag's middle sags between two hands."),
      mass: authoredLimit("kg", "Weigh the assembled obstacle in kilograms."),
    },
    laws: {
      height: {
        operator: "/",
        left: SANDBAG_STACK.height,
        right: SANDBAG_STACK.bags,
      },
      width: {
        operator: "/",
        left: SANDBAG_STACK.width,
        right: SANDBAG_STACK.bags,
      },
      edge: scaled(EDGE, quantity("height")),
    },
    constraints: [
      {
        terms: { height: 1, edge: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The bag's ends stand upright between their two cut edges.",
      },
      {
        terms: { width: 1, edge: -2 },
        minimum: 0,
        open: "minimum",
        reason: "The bag has a flat top between its two cut edges.",
      },
    ],
    choices: {
      parts: foreignSizes(fixtureDrawObstacle, [
        "length",
        "height",
        "width",
        "edge",
        "sag",
        "mass",
      ]),
    },
  });
}

type Dimension = ObstacleDimension;

/** What a bag's long edge is cut back by where its author states nothing, over its height: estimated. */
const EDGE: number = 0.3;
