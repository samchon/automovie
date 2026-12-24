import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieRigChannel,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";

/** Both siderails of a care bed, for the declaration to spread. */
export interface ICareRails {
  /** One panel along each side. */
  parts: Node<IAutoMovieModelElement>[];

  /** Where the raised panels stand. */
  connections: Node<IAutoMovieModelConnection>[];

  /** The drop of each panel. */
  joints: Node<
    IAutoMovieModelJoint<AutoMovieArchetypeBed.CareRail | "lift">
  >[];

  /** The hold on top of each panel. */
  sites: Node<IAutoMovieModelSite<AutoMovieArchetypeBed.CareRail>>[];

  /** The release of each panel. */
  channels: IAutoMovieRigChannel[];

  /** The catch that holds each raised panel until its release. */
  couplings: Node<IAutoMovieRigCoupling>[];
}
type Dimension = AutoMovieArchetypeBed.Dimension;

type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
