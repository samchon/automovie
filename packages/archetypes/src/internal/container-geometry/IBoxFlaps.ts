import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";

/** A carton's four top flaps, hinged along its wall tops. */
export interface IBoxFlaps {
  parts: Node<IAutoMovieModelElement>[];
  connections: Node<IAutoMovieModelConnection>[];
  joints: Node<IAutoMovieModelJoint<Affordance>>[];
  sites: Node<IAutoMovieModelSite<Affordance>>[];
}
type Affordance = AutoMovieArchetypeBox.Affordance;

type Node<Value> = IAutoMovieModelDeclaration.INode<
  Value,
  AutoMovieArchetypeBox.Dimension
>;
