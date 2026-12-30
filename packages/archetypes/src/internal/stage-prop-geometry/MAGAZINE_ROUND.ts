import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMagazine } from "../../models/weapons/AutoMovieArchetypeMagazine";
import { MAGAZINE_ROUNDS } from "./MAGAZINE_ROUNDS";

/**
 * What a full magazine shows and weighs more where its author says nothing, by
 * kind, metres and kilograms: the inert round under its lips, estimated, and
 * the mass of all its rounds.
 */
export const MAGAZINE_ROUND = {
  pistol: {
    roundDiameter: 0.0098,
    roundLength: 0.029,
    noseLength: 0.01,
    rounds: MAGAZINE_ROUNDS.pistol,
  },
  rifle: {
    roundDiameter: 0.0094,
    roundLength: 0.056,
    noseLength: 0.02,
    rounds: MAGAZINE_ROUNDS.rifle,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeMagazine.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeMagazine.Dimension, IAutoMovieModelDeclaration.IExpression<never>>>>
  >
>;
