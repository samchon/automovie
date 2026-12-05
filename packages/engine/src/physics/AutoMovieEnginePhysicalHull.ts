import type {
  IAutoMoviePhysicalHullNearest,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalHullFaces } from "./AutoMovieEnginePhysicalHullFaces";
import { prepareReadPhysicalHullPoint } from "../internal/convex-hull/physical-hull/prepareReadPhysicalHullPoint";

/** Queries a convex hull in its shape-local frame. */
export namespace AutoMovieEnginePhysicalHull {
  /**
   * Prepare a reader of the signed distance alone, in metres.
   *
   * The same query runs, refusals included; only the contact record is
   * omitted.
   */
  export function prepareNearest(
    points: readonly IAutoMovieVector3[],
    details: false,
  ): (p: IAutoMovieVector3) => number;

  /**
   * Prepare a reader of the full contact.
   *
   * Kept last so `Parameters` and `ReturnType` read this overload.
   */
  export function prepareNearest(
    points: readonly IAutoMovieVector3[],
  ): (p: IAutoMovieVector3) => IAutoMoviePhysicalHullNearest.IResult;

  /**
   * Prepare a reader of a hull's nearest surface point to a local point.
   *
   * The distance is signed, negative inside. Inside, the point projects onto
   * the closest face plane and takes its normal. Outside, it projects onto a
   * facing face when that lands in the face's loop, else onto the facing
   * faces' edges, and the normal runs from the surface point to the query.
   * Planes and edges are flattened once per hull.
   *
   * @param points The hull's shape-local points, in metres.
   * @param details False for the signed distance alone.
   * @returns The reader; it throws when the points span no volume.
   */
  export function prepareNearest(
    points: readonly IAutoMovieVector3[],
    details: boolean = true,
  ): (
    p: IAutoMovieVector3,
  ) => IAutoMoviePhysicalHullNearest.IResult | number {
    return prepareReadPhysicalHullPoint(points, details);
  }

  /** Open a group of hull constructors sharing one identity rotation. */
  export function createShapeFactory(): AutoMovieEnginePhysicalHull.IShapeFactory {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
    return {
      rotation,
      offset(
        a: () => IAutoMovieVector3,
        b: () => IAutoMovieVector3,
      ): IAutoMovieVector3 {
        return AutoMovieEngineVector3.subtract(a(), b());
      },
      shape(
        id: string,
        material: string,
        position: IAutoMovieVector3,
        points: IAutoMovieVector3[],
      ): IAutoMoviePhysicalShape {
        return {
          id,
          material,
          transform: { position, rotation },
          kind: "hull",
          points,
          hull: AutoMovieEnginePhysicalHullFaces.build(points),
        };
      },
    };
  }

  /** A group of hull constructors sharing one rotation. */
  export interface IShapeFactory {
    /** The identity rotation every hull of the group shares. */
    rotation: IAutoMovieQuaternion;

    /** Read `a() - b()`, a hull's placement. */
    offset(
      a: () => IAutoMovieVector3,
      b: () => IAutoMovieVector3,
    ): IAutoMovieVector3;

    /** Build a hull shape at a position with the shared rotation. */
    shape(
      id: string,
      material: string,
      position: IAutoMovieVector3,
      points: IAutoMovieVector3[],
    ): IAutoMoviePhysicalShape;
  }
}
