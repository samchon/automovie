import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Shell geometry refers to dimensions resolved by the selected museum record or wearer. */
export interface IArmourShell {
  parts: readonly IArmourShell.Part[];
  connections: readonly IArmourShell.Connection[];
}

export namespace IArmourShell {
  export type Dimension = AutoMovieArchetypeArmour.Dimension;
  export type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  export type Connection = IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;
  export type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
}
