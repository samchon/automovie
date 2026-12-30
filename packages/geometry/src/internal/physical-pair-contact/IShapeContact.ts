import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import type {
  preparePhysicalShapeBounds,
} from "../physical-bounds/preparePhysicalShapeBounds";
import type {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type { IConvexCore } from "../physical-shape/pair/IConvexCore";
import type { IPhysicalShapeWires } from "../physical-shape/pair/IPhysicalShapeWires";
import type {
  preparePlaceShapeSupport,
} from "../physical-shape/support/preparePlaceShapeSupport";
import type {
  prepareReadShapeSupport,
} from "../physical-shape/support/prepareReadShapeSupport";
import type { IRoundContact } from "./IRoundContact";
import type { ShapeNearestAt } from "./ShapeNearestAt";

/*
 * One shape of a pair, with its wires and the readers of the other.
 */
export interface IShapeContact {
  readonly shape: IAutoMoviePhysicalShape;
  /** Parent translation beyond which support features need a relative search. */
  readonly translationLimit?: number;
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
  wires: IPhysicalShapeWires;
  readonly boxCorners?: readonly IAutoMovieVector3[];
  readonly convexCore?: IConvexCore;
  readonly shareFrame?: boolean;
  bounds: ReturnType<typeof preparePhysicalShapeBounds>;
  readonly nearestAt: ShapeNearestAt;
  radius: number;
  place: ReturnType<typeof preparePlaceShapeSupport>;
  support: ReturnType<typeof prepareReadShapeSupport>;
  round: IRoundContact | null;
}
