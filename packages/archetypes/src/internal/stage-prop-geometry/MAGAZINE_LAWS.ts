import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeMagazine.Dimension;
type Law = IAutoMovieModelDeclaration.IArithmetic<Dimension>;

/**
 * How a magazine's bend and a full one's round follow their other sizes where
 * the author measures none; both shares are estimated.
 */
export const MAGAZINE_LAWS = {
  box: { upperCurve: scaled(0.25, quantity<Dimension>("curve")) },
  round: { tipDiameter: scaled(0.2, quantity<Dimension>("roundDiameter")) },
} as const satisfies Readonly<
  Record<"box" | "round", Readonly<Partial<Record<Dimension, Law>>>>
>;
