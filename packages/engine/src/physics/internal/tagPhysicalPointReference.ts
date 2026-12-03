import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalPointBoundLocalReference,
  IAutoMoviePhysicalPointBoundShapeReference,
} from "@automovie/interface";

/*
 * Tag an authored reference once. An earlier untagged reference follows its
 * one supplied member, which the reference types keep exclusive.
 */
export function tagPhysicalPointReference(
  input: IAutoMoviePhysicalPointBound.IReference,
): tagPhysicalPointReference.TaggedPhysicalPointReference {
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

export namespace tagPhysicalPointReference {
  export type TaggedPhysicalPointReference =
    | tagPhysicalPointReference.ILocalPointReference
    | tagPhysicalPointReference.IShapePointReference;

  export interface ILocalPointReference
    extends IAutoMoviePhysicalPointBoundLocalReference {
    type: "local";
  }

  export interface IShapePointReference
    extends IAutoMoviePhysicalPointBoundShapeReference {
    type: "shape";
  }
}
