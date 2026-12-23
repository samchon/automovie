import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSpringboard } from "../../models/gym/AutoMovieArchetypeSpringboard";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { SPRINGBOARD_BANDS } from "./SPRINGBOARD_BANDS";
import { SPRINGBOARD_SHARES } from "./SPRINGBOARD_SHARES";
import { SPRINGBOARD_UNITS } from "./SPRINGBOARD_UNITS";
import { declareSpringboard } from "./declareSpringboard";

type Dimension = AutoMovieArchetypeSpringboard.Dimension;

/** Declare a vault's springboard. */
export function createSpringboardArchetype(
  params: AutoMovieArchetypeSpringboard.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSpringboard.Affordance, Dimension> {
  const { location, id, springs, press, ...fixed } = params;
  const { bands, limits } = statedOrPublished<Dimension>(SPRINGBOARD_BANDS, SPRINGBOARD_UNITS, fixed);
  return declareSpringboard(withReference<Dimension>({
    family: "springboard",
    units: SPRINGBOARD_UNITS,
    seed,
    fixed,
    bands,
    limits: {
      ...limits,
      mass: authoredLimit("kg", "Weighed installed apparatus."),
      ...(fixed.deck === undefined ? {} : { deck: authoredLimit<Dimension>("m", "The deck has a thickness.") }),
    },
    laws: fixed.deck === undefined
      ? { deck: scaled(SPRINGBOARD_SHARES.deck, quantity<Dimension>("front")) }
      : {},
    // @todo Waits for geometry's relation between parts: the deck stays above the floor
    // and above its base. It replaces these inequalities.
    constraints: [
      { terms: { deck: 1, front: -1 }, maximum: 0, reason: "The deck lies above the floor at its run-up edge." },
      { terms: { crest: 1, length: -1 }, maximum: 0, reason: "The deck reaches its height within its length." },
      { terms: { height: 1, front: -1 }, minimum: 0, reason: "The deck rises along the run-up." },
      { terms: { height: 1, deck: -1, base: -1 }, minimum: 0, reason: "The deck lies above its base." },
    ],
  }, { base: SPRINGBOARD_SHARES.thickness, spring: SPRINGBOARD_SHARES.spring }), { location, id, springs, press });
}
