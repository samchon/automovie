import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { withReference } from "../authored-measures/withReference";
import { SPRINGBOARD_BANDS } from "./SPRINGBOARD_BANDS";
import { SPRINGBOARD_SHARES } from "./SPRINGBOARD_SHARES";
import { SPRINGBOARD_UNITS } from "./SPRINGBOARD_UNITS";
import { declareSpringboard } from "./declareSpringboard";

/** Declare a vault's springboard. */
export function createSpringboardArchetype(
  params: AutoMovieArchetypeSpringboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSpringboard.Affordance, Dimension> {
  const { location, id, springs, rows, press, ...fixed } = params;
  return declareSpringboard(withReference<Dimension>({
    family: "springboard",
    units: SPRINGBOARD_UNITS,
    seed,
    fixed,
    bands: SPRINGBOARD_BANDS,
    limits: {
      mass: authoredLimit("kg", "Weighed installed apparatus."),
      ...authoredLimits<Dimension>(SPRINGBOARD_UNITS, {
        deck: "The deck has a thickness.",
        baseLength: "The base has a length.",
      }),
    },
    laws: {
      deck: scaled(SPRINGBOARD_SHARES.deck, quantity<Dimension>("front")),
      baseLength: difference(quantity<Dimension>("length"), scaled(SPRINGBOARD_SHARES.base, quantity<Dimension>("crest"))),
    },
    constraints: [
      { terms: { crest: 1, length: -1 }, maximum: 0, reason: "The deck reaches its height within its length." },
      { terms: { height: 1, front: -1 }, minimum: 0, reason: "The deck rises along the run-up." },
      { terms: { baseLength: 1, length: -1 }, maximum: 0, reason: "The base ends under the deck." },
    ],
  }, { base: SPRINGBOARD_SHARES.thickness, spring: SPRINGBOARD_SHARES.spring }), { location, id, springs, rows, press });
}

type Dimension = AutoMovieArchetypeSpringboard.Dimension;
