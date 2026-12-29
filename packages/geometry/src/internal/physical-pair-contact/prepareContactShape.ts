import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import {
  preparePhysicalShapeBounds,
} from "../physical-bounds/preparePhysicalShapeBounds";
import {
  preparePhysicalShapeFrame,
} from "../physical-shape/frame/preparePhysicalShapeFrame";
import type { IPhysicalShapeWires } from "../physical-shape/pair/IPhysicalShapeWires";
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
import type { IShapeContact } from "./IShapeContact";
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
  let shape: IAutoMoviePhysicalShape = source;
  if (source.kind === "hull") {
    // Resolve a live factory hull once. All readers of this contact share the
    // same faces and the support query keeps the original point tie order.
    // Object rest can invoke excluded accessors again on Node 22.
    const { hull, points, id, material, transform, affineCapsule } = source;
    const snapshot = points.map(({ x, y, z }) => ({ x, y, z }));
    shape = {
      kind: "hull",
      id,
      material,
      transform,
      ...(affineCapsule && { affineCapsule }),
      points: snapshot,
      hull: hull ?? buildPhysicalHullFaces(snapshot),
    };
  }
  const core: IAutoMoviePhysicalShape = cored(shape);
  const wireTransform: IAutoMovieRigidTransform = shape.transform;
  const frame: ReturnType<typeof preparePhysicalShapeFrame> =
    preparePhysicalShapeFrame({
      transform: wireTransform,
    });
  const wires: IPhysicalShapeWires =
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
    ...(corners === undefined ? {} : { boxCorners: corners }),
    convexCore: prepareConvexCore(shape),
    ...(owned && wireTransform === supportTransform
      ? { shareFrame: true }
      : {}),
    bounds,
    nearestAt,
    radius: contactRadius,
    place: preparePlaceShapeSupport({ transform: supportTransform }),
    support: prepareReadShapeSupport(core),
    round: round(shape) ? prepareRoundContact(shape, frame) : null,
  };
}
