import type {
  IAutoMovieModelConnection,
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

/** The parts, joints and places of a pocket clamshell with a mirrored lid. */
export interface IClamshell<Id extends string> {
  /** What the closed case's two sizes must leave for its hinge and its lid. */
  constraints: readonly IAutoMovieModelConstraint<Dimension>[];

  /** Base, powder pan, hinge knuckles, lid, mirror and opening tab. */
  parts: Node<IAutoMovieModelElement>[];

  /** Where the parts meet. */
  connections: Node<IAutoMovieModelConnection>[];

  /** The lid hinge. */
  joints: Node<IAutoMovieModelJoint<Id>>[];

  /** Overlapping joins of the clamshell hinge and tab. */
  fits: Node<IAutoMovieModelFit>[];

  /** The grip, the mirror face, the opening tab and the powder pan. */
  sites: Node<IAutoMovieModelSite<Id>>[];
}
type Dimension = "diameter" | "thickness";

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
