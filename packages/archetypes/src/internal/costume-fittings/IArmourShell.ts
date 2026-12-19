import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** The walls of an armour piece round the body part it covers, centred on it. */
export interface IArmourShell {
  parts: readonly IAutoMovieModelElement[];

  connections: readonly IAutoMovieModelConnection[];

  /** The sizes a fitted piece takes from its wearer, and a mail wall's gauge. */
  derived: Readonly<
    Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>
  >;
}
