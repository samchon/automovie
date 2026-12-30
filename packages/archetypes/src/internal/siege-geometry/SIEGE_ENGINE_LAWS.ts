import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { quantity } from "../authored-measures/quantity";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { SIEGE_ENGINE_SHARES } from "./SIEGE_ENGINE_SHARES";

type Dimension = AutoMovieArchetypeSiegeEngine.Dimension;
type Laws = Readonly<
  Partial<Record<Dimension, IAutoMovieModelDeclaration.IArithmetic<Dimension>>>
>;

const pouchWidth = quantity<Dimension>("pouchWidth");

/** Timbers that grow with the long arm by their shares of it. */
const timbers = (
  shares: Readonly<Record<string, IAutoMovieModelDeclaration.IArithmetic<never>>>,
): Laws =>
  Object.fromEntries(
    Object.entries(shares).map(([key, share]) => [
      key,
      scaled(share, quantity<Dimension>("armLength")),
    ]),
  );

const SHARED: Laws = {
  drumDiameter: scaled(1, quantity<Dimension>("beam")),
  pouchDepth: scaled(0.5, pouchWidth),
  pouchWall: quotient(pouchWidth, 6),
};

/**
 * How each engine's sections follow its long arm, and its pouch's sides its
 * width, where the author measures none, metres.
 */
export const SIEGE_ENGINE_LAWS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Kind, Laws>
> = {
  trebuchet: { ...SHARED, ...timbers(SIEGE_ENGINE_SHARES.trebuchet) },
  mangonel: { ...SHARED, ...timbers(SIEGE_ENGINE_SHARES.mangonel) },
};
