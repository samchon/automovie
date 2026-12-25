import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieGeometryPhysicsPairDistanceTypes,
} from "../../physics/collision/AutoMovieGeometryPhysicsPairDistanceTypes";
import type {
  preparePhysicalShapeBounds,
} from "../physical-bounds/preparePhysicalShapeBounds";
import type {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type {
  preparePlaceShapeSupport,
} from "../physical-shape/support/preparePlaceShapeSupport";
import type {
  prepareReadShapeSupport,
} from "../physical-shape/support/prepareReadShapeSupport";
import { CONTACT_BOX_CORNERS } from "./CONTACT_BOX_CORNERS";
import { CONTACT_CONVEX_CORE } from "./CONTACT_CONVEX_CORE";
import { CONTACT_SUPPORT_FRAME } from "./CONTACT_SUPPORT_FRAME";
import type { IConvexCore } from "../physical-shape/pair/IConvexCore";
import type { IRoundContact } from "./IRoundContact";
import type { ShapeNearest } from "./ShapeNearest";

/*
 * One shape of a pair, with its wires and the readers of the other.
 */
export interface IShapeContact {
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
  wires: AutoMovieGeometryPhysicsPairDistanceTypes.IWires;
  readonly [CONTACT_BOX_CORNERS]?: readonly IAutoMovieVector3[];
  readonly [CONTACT_CONVEX_CORE]?: IConvexCore;
  readonly [CONTACT_SUPPORT_FRAME]?: boolean;
  bounds: ReturnType<typeof preparePhysicalShapeBounds>;
  nearest: ShapeNearest;
  radius: number;
  place: ReturnType<typeof preparePlaceShapeSupport>;
  support: ReturnType<typeof prepareReadShapeSupport>;
  round: IRoundContact | null;
}
