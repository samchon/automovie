import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { DECK_COLORS } from "../../internal/templates/deck/DECK_COLORS";
import { DECK_GUARD } from "../../internal/templates/deck/DECK_GUARD";
import { DECK_REFERENCE } from "../../internal/templates/deck/DECK_REFERENCE";
import { DECK_RULES } from "../../internal/templates/deck/DECK_RULES";
import { DECK_UNITS } from "../../internal/templates/deck/DECK_UNITS";
import type { DeckColored } from "../../internal/templates/deck/DeckColored";
import type { DeckDimension } from "../../internal/templates/deck/DeckDimension";
import type { DeckDrawnDimension } from "../../internal/templates/deck/DeckDrawnDimension";
import { declareDeckPart } from "../../internal/templates/deck/declareDeckPart";

/** A stretch of a ship's open weather deck between its guardrails. */
export namespace AutoMovieArchetypeDeck {
  export type Affordance = "top" | "leftRail" | "rightRail";
  export type DrawnDimension = DeckDrawnDimension;
  export type Dimension = DeckDimension;
  export type Colored = DeckColored;

  export const COLORS: Readonly<Record<Colored, string>> = DECK_COLORS;
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DECK_UNITS;
  export const REFERENCE: Readonly<Record<"length" | "beam" | "plate", number>> = DECK_REFERENCE;
  export const GUARD: Readonly<Record<DrawnDimension, number>> = DECK_GUARD;
  export const RULES: Readonly<Record<DrawnDimension, IAutoMovieModelLimit<Dimension>>> = DECK_RULES;

  export interface IPartParams extends Readonly<Partial<Record<DrawnDimension, number>>> {
    readonly length?: number;
    readonly beam?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly plate?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly guard?: "iso5480" | "specimen";
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The deck as a part, whose port `base` is the middle of its walking surface. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDeckPart(params);
  }
}
