import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRelationBody } from "./IRelationBody";

/** A part as one convex body, in the model at rest. */
export interface IRelationCarrier {
  /** One of its solids, which all move as one. */
  readonly body: IRelationBody;
  readonly points: readonly IAutoMovieVector3[];
  /** Metres by which the hull of the points is grown. */
  readonly radius: number;
  /** Faces of the hull; empty where the points span no volume. */
  readonly faces: readonly IAutoMoviePhysicalHullFaces.IFace[];
}
