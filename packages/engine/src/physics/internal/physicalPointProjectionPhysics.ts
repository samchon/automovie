import type {
  IAutoMoviePhysicalPointBound,
  IAutoMoviePhysicalPointBoundLocalReference,
  IAutoMoviePhysicalPointBoundShapeReference,
} from "@automovie/interface";

export namespace physicalPointProjectionPhysics {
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
