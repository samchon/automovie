import type { IAutoMovieConstructionSource } from "@automovie/interface";

import type * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";

/** A combined walk can capture the detached analytic body before drawing. */
export interface IConstructionSelection {
  readonly slots: ReadonlyMap<IAutoMovieConstructionSource, IConstructionSourceSlot>;
  readonly skin: boolean;
  readonly capture: boolean;
  readonly trace?: IConstructionVertexTrace;
}

type IConstructionSourceSlot = AutoMovieGeometrySolidConstructionOperations.IConstructionSourceSlot;
