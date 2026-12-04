import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { admitPhysicalGeometryPrediction } from "./admitPhysicalGeometryPrediction";
import { readPhysicalGeometryContactReceipt } from "./readPhysicalGeometryContactReceipt";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;

/**
 * Marks a provider whose own methods can reuse prepared shape geometry.
 *
 * Proxies and injected methods retain their receiver and argument list.
 */
export class NativePhysicalGeometryQueries implements Queries {
  readonly #native = true;

  public static readonly contactMethod: Queries["contact"] = contact;
  public static readonly projectMethod: Queries["project"] = project;
  public static readonly minimumYMethod: Queries["minimumY"] = minimumY;

  public contact: Queries["contact"] = contact;

  public minimumY: Queries["minimumY"] = minimumY;

  public project: Queries["project"] = project;

  private static owns(geometry: Pick<Queries, "contact">): boolean {
    return typeof geometry === "object" && geometry !== null && #native in geometry;
  }

  /** Inspect the owned data method without invoking a getter. */
  public static stock<Key extends "contact" | "minimumY" | "project">(
    geometry: Pick<Queries, "contact" | Key>,
    key: Key,
    method: Queries[Key],
  ): boolean {
    return (
      NativePhysicalGeometryQueries.owns(geometry) &&
      Object.getOwnPropertyDescriptor(geometry, key)?.value === method
    );
  }
}

/** Read contact when both shapes are supplied at the query. */
function contact(
  a: Collider,
  b: Collider,
  t: number,
  prediction: number = 0,
): IAutoMovieContactReceipt | null {
  admitPhysicalGeometryPrediction(prediction);
  const boundsA: Bounds =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(a.shape)(a.pose);
  const boundsB: Bounds =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(b.shape)(b.pose);
  return readPhysicalGeometryContactReceipt(
    a,
    b,
    t,
    prediction,
    boundsA,
    boundsB,
    () => AutoMovieEnginePhysics.prepareShapePairContact(a.shape, b.shape)(a.pose, b.pose),
  );
}

function project(collider: Collider, point: IAutoMovieVector3): IAutoMovieVector3 {
  const nearest = AutoMovieEnginePhysics.preparePhysicalShapeNearest(
    collider.shape,
  );
  return { ...nearest(collider.pose, point, point).point };
}

function minimumY(collider: Collider): number {
  return AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(
    collider.shape,
  )(collider.pose);
}
