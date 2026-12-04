import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import { physicalHullEdges } from "../../internal/convex-hull/physical-hull/physicalHullEdges";

export namespace PhysicalShapePairDistanceImplementationData {
  /* Corner bits select the positive X, Y and Z half-extents. */
  export const BOX_EDGES: readonly (readonly [number, number])[] = [
    [0, 4],
    [0, 2],
    [0, 1],
    [1, 5],
    [1, 3],
    [2, 3],
    [2, 6],
    [4, 6],
    [4, 5],
    [3, 7],
    [5, 7],
    [6, 7],
  ];

  /** Read one signed box corner in its local frame. */
  export function boxCorner(
    half: IAutoMovieVector3,
    corner: number,
  ): IAutoMovieVector3 {
    return {
      x: (corner & 4) === 0 ? -half.x : half.x,
      y: (corner & 2) === 0 ? -half.y : half.y,
      z: (corner & 1) === 0 ? -half.z : half.z,
    };
  }

  /*
   * The wire frame of one shape.
   */
  export function frameOf(
    shape: IAutoMoviePhysicalShape,
  ): AutoMovieEnginePhysicsPairDistanceTypes.IWires {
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
        segments: BOX_EDGES.map(
          ([a, b]): [IAutoMovieVector3, IAutoMovieVector3] => [
            boxCorner(h, a),
            boxCorner(h, b),
          ],
        ),
        radius: 0,
      };
    }
    if (shape.kind === "hull") {
      const hull: IAutoMoviePhysicalHullFaces.IHull = AutoMovieEnginePhysics.physicalShapeHull(
        shape,
      );
      return { segments: hull.edges ?? physicalHullEdges(hull), radius: 0 };
    }
    shape satisfies never;
    throw new Error("Unknown physical shape kind");
  }
}
