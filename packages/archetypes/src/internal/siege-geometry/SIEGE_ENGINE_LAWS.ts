import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { SIEGE_ENGINE_REFERENCE } from "./SIEGE_ENGINE_REFERENCE";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const pouchWidth = quantity<Dimension>("pouchWidth");

/** Timbers of these sizes at the kind's reference arm grow with the arm. */
const timbers = (
  kind: AutoMovieArchetypeSiegeEngine.Kind,
  sizes: Readonly<Partial<Record<Dimension, number>>>,
): Laws =>
  Object.fromEntries(
    Object.entries(sizes).map(([key, size]) => [
      key,
      scaled(
        size / SIEGE_ENGINE_REFERENCE[kind].armLength,
        quantity<Dimension>("armLength"),
      ),
    ]),
  );

const SHARED: Laws = {
  drumDiameter: scaled(1, quantity<Dimension>("beam")),
  pouchDepth: scaled(0.5, pouchWidth),
  pouchWall: scaled(1 / 6, pouchWidth),
};

/**
 * How each engine's sections follow its long arm, and its pouch's sides its
 * width, where the author measures none. The sections are authored for the two
 * reference engines, metres: no source gives them.
 */
export const SIEGE_ENGINE_LAWS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Kind, Laws>
> = {
  trebuchet: {
    ...SHARED,
    ...timbers("trebuchet", {
      post: 0.25,
      beam: 0.3,
      boxSide: 1,
      buttDiameter: 0.3,
      tipDiameter: 0.08,
      axleDiameter: 0.1,
    }),
  },
  mangonel: {
    ...SHARED,
    ...timbers("mangonel", {
      post: 0.25,
      beam: 0.3,
      buttDiameter: 0.3,
      tipDiameter: 0.3,
      axleDiameter: 0.25,
    }),
  },
};
