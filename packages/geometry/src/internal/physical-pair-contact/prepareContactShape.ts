import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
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
  // Use the smallest feature, in the same units and error budget as
  // assembleSeparationCore. Its local displacement must also fit.
  let feature = Infinity;
  if (shape.kind === "box") {
    const { x, y, z } = shape.halfExtents;
    feature = Math.min(x, y, z);
  } else if (shape.kind === "hull") {
    for (const [a, b] of wires.segments) {
      const length = hypotBinary64(a.x - b.x, a.y - b.y, a.z - b.z);
      if (length > 0) feature = Math.min(feature, length);
    }
  }
  const { x, y, z } = wireTransform.position;
  return {
    shape,
    translationLimit: feature * (SEPARATION_SHARE / (64 * Number.EPSILON)) -
      Math.max(Math.abs(x), Math.abs(y), Math.abs(z)),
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
    round: round(shape) ? prepareRoundContact(shape, wireTransform) : null,
  };
}
