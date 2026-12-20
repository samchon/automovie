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
import type { IContactConvexCore } from "./IContactConvexCore";
import type { IShapeContact } from "./IShapeContact";
import { SHAPE_NEAREST_AT } from "./SHAPE_NEAREST_AT";
import type { ShapeNearestAt } from "./ShapeNearestAt";
import { cored } from "./cored";
import { prepareRoundContact } from "./prepareRoundContact";
import { radius } from "./radius";
import { readContactBoxCorners } from "./readContactBoxCorners";
import { round } from "./round";

/* Private contacts can share prepared wire vertices and support frames. */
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
  const convexCore: IContactConvexCore = buildConvexCore(shape);
  return {
    frame,
    wires,
    ...(corners === undefined ? {} : { [CONTACT_BOX_CORNERS]: corners }),
    [CONTACT_CONVEX_CORE]: convexCore,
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

function buildConvexCore(shape: IAutoMoviePhysicalShape): IContactConvexCore {
  if (shape.kind === "sphere") return { kind: "sphere", gjkReady: true };
  if (shape.kind === "capsule")
    return {
      kind: "capsule",
      halfLength: shape.halfLength,
      gjkReady:
        Number.isFinite(shape.halfLength) &&
        Math.abs(shape.halfLength) < 1e140,
    };
  if (shape.kind === "box") {
    const hx: number = shape.halfExtents.x;
    const hy: number = shape.halfExtents.y;
    const hz: number = shape.halfExtents.z;
    const boundRadius: number = Math.hypot(hx, hy, hz);
    return {
      kind: "box",
      hx,
      hy,
      hz,
      gjkReady:
        hx < 1e140 &&
        hy < 1e140 &&
        hz < 1e140 &&
        boundRadius > 1e-140,
    };
  }
  const vertices: readonly IAutoMovieVector3[] = shape.hull!.vertices;
  const count: number = vertices.length;
  const coords: Float64Array = new Float64Array(count * 3);
  let safeCoords: boolean = true;
  for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
    const p: IAutoMovieVector3 = vertices[i]!;
    const px: number = p.x;
    const py: number = p.y;
    const pz: number = p.z;
    coords[o] = px;
    coords[o + 1] = py;
    coords[o + 2] = pz;
    if (
      !Number.isFinite(px) ||
      !Number.isFinite(py) ||
      !Number.isFinite(pz) ||
      Math.abs(px) >= 1e140 ||
      Math.abs(py) >= 1e140 ||
      Math.abs(pz) >= 1e140
    )
      safeCoords = false;
  }
  return {
    kind: "hull",
    coords,
    count,
    gjkReady: safeCoords && shape.hull!.faces.length > 0 && count > 0,
  };
}
