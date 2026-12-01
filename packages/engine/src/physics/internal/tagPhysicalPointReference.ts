import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalPointBoundLocalReference,
  IAutoMoviePhysicalPointBoundShapeReference,
} from "@automovie/interface";

export type TaggedPhysicalPointReference =
  | ILocalPointReference
  | IShapePointReference;

export interface ILocalPointReference
  extends IAutoMoviePhysicalPointBoundLocalReference {
  type: "local";
}

export interface IShapePointReference
  extends IAutoMoviePhysicalPointBoundShapeReference {
  type: "shape";
}

/*
 * Tag an authored reference once. An earlier untagged reference follows its
 * one supplied member, which the reference types keep exclusive.
 */
export function tagPhysicalPointReference(
  input: IAutoMoviePhysicalPointBound.IReference,
): TaggedPhysicalPointReference {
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
