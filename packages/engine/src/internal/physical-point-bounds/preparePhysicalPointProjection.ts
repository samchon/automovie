import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import type { ITaggedPhysicalPointReference } from "./ITaggedPhysicalPointReference";
import { tagPhysicalPointReference } from "./tagPhysicalPointReference";

/** Read a point projection from candidate poses and any external body's observed pose. */
export function preparePhysicalPointProjection(
  body: string,
  profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
  bound: IAutoMoviePhysicalPointBound,
): (
  actual: Readonly<
    Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
  >,
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => number {
  /**
   * Evaluate one scalar relationship with coherent same-body motion and an actual
   * external reference. The shape direction is converted from world to bone-local
   * coordinates.
   */
  const source: ITaggedPhysicalPointReference = tagPhysicalPointReference(
    bound.reference,
  );
  const own: boolean = source.body === body;
  function prepareReference(): (
    reference: IAutoMovieRigidTransform,
  ) => IAutoMovieVector3 {
    if (source.type !== "shape")
      return AutoMovieEnginePhysics.preparePhysicalSupportPoint(
        source.localPoint,
      );
    const anchor: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor
    > = AutoMovieEnginePhysics.preparePhysicalShapeSurfaceAnchor(
      profiles[source.body]!.segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === source.bone,
      )!.shapes.find(
        (shape: IAutoMoviePhysicalShape): boolean =>
          shape.id === source.shape,
      )!,
    );
    return (reference) =>
      anchor(
        reference,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(reference.rotation),
          bound.axis,
        ),
      ).point;
  }
  const pointOf: (reference: IAutoMovieRigidTransform) => IAutoMovieVector3 =
    prepareReference();
  const bone: string = bound.source.bone;
  const sourceOf: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3 =
    AutoMovieEnginePhysics.preparePhysicalSupportPoint(
      bound.source.localPoint,
    );
  return (
    actual: Readonly<
      Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
    >,
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): number => {
    const reference: IAutoMovieRigidTransform | undefined = own
      ? poses[source.bone]
      : actual[source.body]?.[source.bone];
    if (!reference)
      throw new Error(
        "Point relationship is missing its actual reference: " + bound.id,
      );
    const point: IAutoMovieVector3 = pointOf(reference);
    return AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(sourceOf(poses[bone]!), point),
      bound.axis,
    );
  };
}
