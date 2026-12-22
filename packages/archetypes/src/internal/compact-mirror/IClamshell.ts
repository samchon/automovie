import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  "diameter" | "thickness"
>;

/** The parts, joints and places of a pocket clamshell with a mirrored lid. */
export interface IClamshell<Id extends string> {
  /** Base, powder pan, hinge barrel, lid, mirror and opening tab. */
  parts: Node<IAutoMovieModelElement>[];

  /** Where the parts meet. */
  connections: Node<IAutoMovieModelConnection>[];

  /** The lid hinge. */
  joints: Node<IAutoMovieModelJoint<Id>>[];

  /** The grip, the mirror face, the opening tab and the powder pan. */
  sites: Node<IAutoMovieModelSite<Id>>[];
}
