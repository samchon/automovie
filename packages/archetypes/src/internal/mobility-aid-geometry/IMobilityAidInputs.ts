import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";

/** What a cane, a walking frame or an infusion stand is declared from. */
export interface IMobilityAidInputs
  extends Readonly<
    Partial<Record<AutoMovieArchetypeMobilityAid.Dimension, number>>
  > {
  readonly location?: IAutoMovieCompilerLocation;
  readonly id?: string;
  readonly kind?: AutoMovieArchetypeMobilityAid.Kind;
  readonly variant?: "standard";
  readonly sizes?: "published" | "specimen";
  readonly model?: AutoMovieArchetypeMobilityAid.Model;
  readonly build?: object;
  readonly colors?: object;
}
