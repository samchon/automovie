import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapePairContact,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

type Queries = IAutoMoviePreparePhysicalGeometry.IQueries;
type Collider = IAutoMoviePreparePhysicalGeometry.ICollider;
type Shape = Omit<Collider, "pose">;
type Pose = IAutoMovieRigidTransform;
type Bounds = IAutoMoviePhysicalShapeBounds.IResult;
type Contact = (
  first: Pose,
  second: Pose,
  t: number,
  ...prediction: [number?]
) => IAutoMovieContactReceipt | null;
type Project = (pose: Pose, point: IAutoMovieVector3) => IAutoMovieVector3;

/*
 * A private native query owner. Shape rows can specialize its exact methods.
 * Wrappers and injected providers, including proxies around this instance,
 * dispatch their own methods with the original receiver and arguments.
 */
class NativePhysicalGeometryQueries implements Queries {
  readonly #native = true;

  public contact: Queries["contact"] = contact;

  public minimumY: Queries["minimumY"] = minimumY;

  public project: Queries["project"] = project;

  public static owns(geometry: Pick<Queries, "contact">): boolean {
    return typeof geometry === "object" && geometry !== null && #native in geometry;
  }
}

export namespace preparePhysicalGeometryQueries {
  /* Raw world bounds and local geometry retained by one placed scene part. */
  export interface IPlacedShape {
    readonly collider: Collider;
    readonly bounds: Bounds;
    native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
  }

  /* Keep the public result's plain object prototype and own methods. */
  export function createNativePhysicalGeometryQueries(): Queries {
    const geometry = new NativePhysicalGeometryQueries();
    Object.setPrototypeOf(geometry, Object.prototype);
    return geometry;
  }

  /*
   * Prepare a shape used by one or more fixed pairs. An invalid shape retains
   * the dynamic path, so the existing prediction and bounds checks still decide
   * whether and when its exact geometry is queried.
   */
  export function preparePhysicalGeometryShape(
    geometry: Queries,
    collider: Shape,
  ): IPreparedShape {
    if (stock(geometry, "contact", contact))
      try {
        return {
          collider,
          native: AutoMovieEnginePhysics.prepareShapeContact(collider.shape),
        };
      } catch {
        return { collider };
      }
    return { collider };
  }

  /* Bind both declared shapes while their world poses remain live. */
  export function preparePhysicalGeometryContact(
    geometry: Queries,
    a: IPreparedShape,
    b: IPreparedShape,
  ): Contact {
    const first = a.native;
    const second = b.native;
    if (first === undefined || second === undefined)
      return (poseA, poseB, t, ...prediction) =>
        geometry.contact(
          { ...a.collider, pose: poseA },
          { ...b.collider, pose: poseB },
          t,
          ...prediction,
        );
    return (poseA, poseB, t, ...prediction) => {
      const requested: Queries["contact"] = geometry.contact;
      if (requested !== contact)
        return Reflect.apply(requested, geometry, [
          { ...a.collider, pose: poseA },
          { ...b.collider, pose: poseB },
          t,
          ...prediction,
        ]);
      const margin: number = prediction[0] === undefined ? 0 : prediction[0];
      admitPrediction(margin);
      const boundsA: Bounds = first.bounds(poseA);
      const boundsB: Bounds = second.bounds(poseB);
      return readContact(
        a.collider,
        b.collider,
        t,
        margin,
        boundsA,
        boundsB,
        () =>
          AutoMovieEnginePhysics.readShapePairContact(
            first,
            second,
            poseA,
            poseB,
            [boundsA, boundsB],
          ),
      );
    };
  }

  /*
   * Read contact in one evaluated scene snapshot. FCL ae86ecde
   * (CollisionObject::computeAABB, BSD) separates placed bounds from shape
   * geometry. Retain the raw box and bind convex geometry on its first use,
   * then share both across pairs. Keep the lighter round-pair path.
   */
  export function readPlacedPhysicalGeometryContact(
    geometry: Pick<Queries, "contact">,
    a: IPlacedShape,
    b: IPlacedShape,
    t: number,
    prediction: number,
  ): IAutoMovieContactReceipt | null {
    if (!stock(geometry, "contact", contact))
      return geometry.contact(a.collider, b.collider, t, prediction);
    admitPrediction(prediction);
    function witness(): IAutoMoviePhysicalShapePairContact {
      const first: Collider = a.collider;
      const second: Collider = b.collider;
      if (
        (first.shape.kind === "sphere" || first.shape.kind === "capsule") &&
        (second.shape.kind === "sphere" || second.shape.kind === "capsule")
      )
        return AutoMovieEnginePhysics.prepareShapePairContact(
          first.shape,
          second.shape,
        )(first.pose, second.pose);
      return AutoMovieEnginePhysics.readShapePairContact(
        (a.native ??= AutoMovieEnginePhysics.prepareShapeContact(first.shape)),
        (b.native ??= AutoMovieEnginePhysics.prepareShapeContact(second.shape)),
        first.pose,
        second.pose,
        [a.bounds, b.bounds],
      );
    }
    return readContact(
      a.collider,
      b.collider,
      t,
      prediction,
      a.bounds,
      b.bounds,
      witness,
    );
  }

  /* Bind the projected shape while its pose and the point remain live. */
  export function preparePhysicalGeometryProjection(
    geometry: Queries,
    shape: IPreparedShape,
  ): Project {
    const nearest = shape.native?.nearest;
    if (nearest === undefined || !stock(geometry, "project", project))
      return (pose, point) => geometry.project({ ...shape.collider, pose }, point);
    return (pose, point) => {
      const requested: Queries["project"] = geometry.project;
      return requested === project
        ? { ...nearest(pose, point, point).point }
        : Reflect.apply(requested, geometry, [
            { ...shape.collider, pose },
            point,
          ]);
    };
  }

  /* Bind a floor query while its parent pose remains live. */
  export function preparePhysicalGeometryMinimumY(
    geometry: Queries,
    shape: Shape,
  ): (pose: Pose) => number {
    if (stock(geometry, "minimumY", minimumY)) {
      try {
        const read = AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowest(
          shape.shape,
        );
        return (pose) => {
          const requested: Queries["minimumY"] = geometry.minimumY;
          return requested === minimumY
            ? read(pose)
            : Reflect.apply(requested, geometry, [{ ...shape, pose }]);
        };
      } catch {
        // Let the original method report invalid fixed geometry at query time.
      }
    }
    return (pose) => geometry.minimumY({ ...shape, pose });
  }
}

interface IPreparedShape {
  readonly collider: Shape;
  readonly native?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}

/* Inspect the owned data method without invoking an injected getter. */
function stock<Key extends "contact" | "minimumY" | "project">(
  geometry: Pick<Queries, "contact" | Key>,
  key: Key,
  method: Queries[Key],
): boolean {
  return (
    NativePhysicalGeometryQueries.owns(geometry) &&
    Object.getOwnPropertyDescriptor(geometry, key)?.value === method
  );
}

/* The general query when the shapes themselves are supplied at the read. */
function contact(
  a: Collider,
  b: Collider,
  t: number,
  prediction: number = 0,
): IAutoMovieContactReceipt | null {
  admitPrediction(prediction);
  const boundsA: Bounds =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(a.shape)(a.pose);
  const boundsB: Bounds =
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(b.shape)(b.pose);
  return readContact(a, b, t, prediction, boundsA, boundsB, () =>
    AutoMovieEnginePhysics.prepareShapePairContact(a.shape, b.shape)(
      a.pose,
      b.pose,
    ),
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

function admitPrediction(prediction: number): void {
  if (prediction < 0)
    throw new Error("Invalid physical contact query time or prediction");
}

/*
 * The shared broad-phase test and exact receipt, with the narrow-phase witness
 * read only inside the prediction margin.
 */
function readContact(
  a: Shape,
  b: Shape,
  t: number,
  prediction: number,
  boundsA: Bounds,
  boundsB: Bounds,
  witness: () => IAutoMoviePhysicalShapePairContact,
): IAutoMovieContactReceipt | null {
  if (
    AXES.some(
      (axis: keyof IAutoMovieVector3): boolean =>
        Math.max(
          boundsA.min[axis] - boundsB.max[axis],
          boundsB.min[axis] - boundsA.max[axis],
        ) > prediction,
    )
  )
    return null;
  const measured: IAutoMoviePhysicalShapePairContact = witness();
  if (measured.distance > prediction) return null;
  return {
    id: `geometry:${a.body}/${a.bone}/${a.shape.id}:${b.body}/${b.bone}/${b.shape.id}:${t}`,
    source: "geometric",
    start: t,
    end: t,
    a: {
      body: a.body,
      bone: a.bone,
      shape: a.shape.id,
      material: a.shape.material,
    },
    b: {
      body: b.body,
      bone: b.bone,
      shape: b.shape.id,
      material: b.shape.material,
    },
    point: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(measured.pointA, measured.pointB),
      0.5,
    ),
    normal: measured.normal,
    impulse: null,
    separation: measured.distance,
    compression: Math.max(0, -measured.distance),
  };
}

const AXES: readonly (keyof IAutoMovieVector3)[] = ["x", "y", "z"];
