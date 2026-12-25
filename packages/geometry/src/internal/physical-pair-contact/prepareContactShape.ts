import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieGeometryPhysicsPairDistanceTypes,
} from "../../physics/collision/AutoMovieGeometryPhysicsPairDistanceTypes";
import {
  readPhysicalShapeHull,
} from "../convex-hull/physical-hull/readPhysicalShapeHull";
import {
  preparePhysicalShapeBounds,
} from "../physical-bounds/preparePhysicalShapeBounds";
import {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import { prepareConvexCore } from "../physical-shape/pair/prepareConvexCore";
import {
  readPhysicalShapeWires,
} from "../physical-shape/pair/readPhysicalShapeWires";
import {
  preparePhysicalShapeNearestQuery,
} from "../physical-shape/query/preparePhysicalShapeNearestQuery";
import {
  preparePlaceShapeSupport,
} from "../physical-shape/support/preparePlaceShapeSupport";
import {
  prepareReadShapeSupport,
} from "../physical-shape/support/prepareReadShapeSupport";
import { CONTACT_BOX_CORNERS } from "./CONTACT_BOX_CORNERS";
import { CONTACT_CONVEX_CORE } from "./CONTACT_CONVEX_CORE";
import { CONTACT_SUPPORT_FRAME } from "./CONTACT_SUPPORT_FRAME";
import type { IShapeContact } from "./IShapeContact";
import { SHAPE_NEAREST_AT } from "./SHAPE_NEAREST_AT";
import type { ShapeNearestAt } from "./ShapeNearestAt";
import { cored } from "./cored";
import { prepareRoundContact } from "./prepareRoundContact";
import { radius } from "./radius";
import { readContactBoxCorners } from "./readContactBoxCorners";
import { round } from "./round";

/**
 * Prepare one shape of a pair for its contacts.
 *
 * @param owned Whether the caller keeps the result to itself, so that its wire vertices and
 *   support frames can be shared between the readings of one contact.
 */
export function prepareContactShape(
  source: IAutoMoviePhysicalShape,
  owned: boolean,
): IShapeContact {
  const shape: IAutoMoviePhysicalShape =
    source.kind === "hull" && source.hull === undefined
      ? { ...source, hull: readPhysicalShapeHull(source) }
      : source;
  const core: IAutoMoviePhysicalShape = cored(shape);
  const wireTransform: IAutoMovieRigidTransform = shape.transform;
  const frame: ReturnType<typeof preparePhysicalShapeFrame> =
    preparePhysicalShapeFrame({
      transform: wireTransform,
    });
  const wires: AutoMovieGeometryPhysicsPairDistanceTypes.IWires =
    readPhysicalShapeWires(shape);
  const bounds: IShapeContact["bounds"] = preparePhysicalShapeBounds(shape);
  const nearestAt: ShapeNearestAt =
    preparePhysicalShapeNearestQuery(shape);
  const corners: readonly IAutoMovieVector3[] | undefined =
    owned && shape.kind === "box" ? readContactBoxCorners(wires) : undefined;
  const contactRadius: number = radius(shape);
  const supportTransform: IAutoMovieRigidTransform = core.transform;
  return {
    frame,
    wires,
    ...(corners === undefined ? {} : { [CONTACT_BOX_CORNERS]: corners }),
    [CONTACT_CONVEX_CORE]: prepareConvexCore(shape),
    ...(owned && wireTransform === supportTransform
      ? { [CONTACT_SUPPORT_FRAME]: true }
      : {}),
    bounds,
    nearest: Object.assign(
      (
        pose: IAutoMovieRigidTransform,
        a: IAutoMovieVector3,
        b: IAutoMovieVector3,
      ): IAutoMoviePhysicalShapeNearest.IResult => nearestAt(pose)(a, b),
      { [SHAPE_NEAREST_AT]: nearestAt },
    ),
    radius: contactRadius,
    place: preparePlaceShapeSupport({ transform: supportTransform }),
    support: prepareReadShapeSupport(core),
    round: round(shape) ? prepareRoundContact(shape, frame) : null,
  };
}
