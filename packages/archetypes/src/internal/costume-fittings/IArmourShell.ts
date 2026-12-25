import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelRelation,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Shell geometry refers to dimensions resolved by the selected museum record or wearer. */
export interface IArmourShell {
  parts: readonly IArmourShell.Part[];
  fits?: readonly IArmourShell.Fit[];
  connections: readonly IArmourShell.Connection[];
  joints?: readonly IArmourShell.Joint[];
  relations?: readonly IArmourShell.Relation[];

  /** What a piece has beside the site where it is worn. */
  sites?: readonly IArmourShell.Site[];
}

export namespace IArmourShell {
  export type Dimension = AutoMovieArchetypeArmour.Dimension;
  export type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  export type Fit = IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, Dimension>;
  export type Connection = IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>;
  export type Joint = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelJoint<AutoMovieArchetypeArmour.Affordance>,
    Dimension
  >;
  export type Relation = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelRelation<AutoMovieArchetypeArmour.Affordance>,
    Dimension
  >;
  export type Site = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<AutoMovieArchetypeArmour.Affordance>,
    Dimension
  >;
  export type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
}
