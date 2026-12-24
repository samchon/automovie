import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/** A key sunk in a case's edge: the recess it needs and the parts that fill it. */
export interface IDeviceEdgeButton {
  /** The recess's corners, in the order the case's outline runs. */
  readonly notch: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelOutlinePoint,
    Dimension
  >[];

  /** The key and the plate round it. */
  readonly parts: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  >[];

  /** Their places. */
  readonly connections: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >[];
}

type Dimension = AutoMovieArchetypeDevice.Dimension;
