import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";

/** What a brush head adds to the handle that runs into it. */
export interface IHairbrushHead {
  /** Centre of the handle's butt. */
  butt: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

  /** Where the handle ends, at or inside the head. */
  neck: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

  /** The head and one bristle of each row. */
  parts: readonly Node<IAutoMovieModelElement>[];

  /** The rows of bristles. */
  repeats: readonly Node<IAutoMovieModelRepeat>[];

  /** Axial rings with a repeated pin around each station. */
  groups?: readonly IAutoMovieModelDeclaration.IGroup<Dimension>[];

  /** What places the head. */
  connections: readonly Node<IAutoMovieModelConnection>[];

  /** The working face. */
  face: Node<IAutoMovieModelSite<AutoMovieArchetypeHairCare.Affordance>>;
}
type Dimension = AutoMovieArchetypeHairCare.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
