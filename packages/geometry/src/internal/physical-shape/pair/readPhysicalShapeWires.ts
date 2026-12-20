import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsPairDistanceTypes } from "../../../physics/collision/AutoMovieGeometryPhysicsPairDistanceTypes";
import { physicalHullEdges } from "../../convex-hull/physical-hull/physicalHullEdges";
import { readPhysicalShapeHull } from "../../convex-hull/physical-hull/readPhysicalShapeHull";
import { physicalBoxEdges } from "./physicalBoxEdges";
import { readPhysicalBoxCorner } from "./readPhysicalBoxCorner";

/** Read a shape's wire frame about its centre, widened by its radius. */
export function readPhysicalShapeWires(
  shape: IAutoMoviePhysicalShape,
): AutoMovieGeometryPhysicsPairDistanceTypes.IWires {
  if (shape.kind === "sphere")
    return {
      segments: [
        [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
        ],
      ],
      radius: shape.radius,
    };
  if (shape.kind === "capsule")
    return {
      segments: [
        [
          { x: 0, y: -shape.halfLength, z: 0 },
          { x: 0, y: shape.halfLength, z: 0 },
        ],
      ],
      radius: shape.radius,
    };
  if (shape.kind === "box") {
    const h: IAutoMovieVector3 = shape.halfExtents;
    return {
      segments: physicalBoxEdges.map(
        ([a, b]): [IAutoMovieVector3, IAutoMovieVector3] => [
          readPhysicalBoxCorner(h, a),
          readPhysicalBoxCorner(h, b),
        ],
      ),
      radius: 0,
    };
  }
  if (shape.kind === "hull") {
    const hull: IAutoMoviePhysicalHullFaces.IHull = readPhysicalShapeHull(
      shape,
    );
    return { segments: hull.edges ?? physicalHullEdges(hull), radius: 0 };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}
