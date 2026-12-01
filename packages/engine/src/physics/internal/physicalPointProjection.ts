import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalPointBoundLocalReference,
  IAutoMoviePhysicalPointBoundShapeReference,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { physicalShapeSurfaceAnchor } from "./physicalShapeSurfaceAnchor";
import { physicalSupportPoint } from "./physicalSupportPoint";

/*
 * Evaluate one scalar relationship with coherent same-body motion and an actual
 * external reference. The shape direction is converted from world to bone-local
 * coordinates.
 */
export function physicalPointProjection(
  body: string,
  profiles: Readonly<Record<string, IAutoMoviePhysicalProfile>>,
  actual: Readonly<
    Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
  >,
  bound: IAutoMoviePhysicalPointBound,
  poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
): number {
  const source: physicalPointProjection.IReference =
    physicalPointProjection.reference(bound.reference);
  const reference: IAutoMovieRigidTransform | undefined =
    source.body === body
      ? poses[source.bone]
      : actual[source.body]?.[source.bone];
  if (!reference)
    throw new Error(
      "Point relationship is missing its actual reference: " + bound.id,
    );
  const point: IAutoMovieVector3 =
    source.type === "shape"
      ? physicalShapeSurfaceAnchor(
          reference,
          profiles[source.body]!.segments.find(
            (segment: IAutoMoviePhysicalSegment): boolean =>
              segment.bone === source.bone,
          )!.shapes.find(
            (shape: IAutoMoviePhysicalShape): boolean =>
              shape.id === source.shape,
          )!,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(reference.rotation),
            bound.axis,
          ),
        ).point
      : physicalSupportPoint(reference, source.localPoint);
  return AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      physicalSupportPoint(poses[bound.source.bone]!, bound.source.localPoint),
      point,
    ),
    bound.axis,
  );
}

export namespace physicalPointProjection {
  export type IReference = ILocal | IShape;

  export interface ILocal extends IAutoMoviePhysicalPointBoundLocalReference {
    type: "local";
  }

  export interface IShape extends IAutoMoviePhysicalPointBoundShapeReference {
    type: "shape";
  }

  /*
   * Tag an authored reference once. An earlier untagged reference follows its
   * one supplied member, which the reference types keep exclusive.
   */
  export function reference(
    input: IAutoMoviePhysicalPointBound.IReference,
  ): IReference {
    return input.shape !== undefined
      ? {
          type: "shape",
          body: input.body,
          bone: input.bone,
          shape: input.shape,
        }
      : {
          type: "local",
          body: input.body,
          bone: input.bone,
          localPoint: input.localPoint,
        };
  }
}
