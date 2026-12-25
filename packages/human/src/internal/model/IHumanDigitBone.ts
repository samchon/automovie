import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What the axes of a digit's joint are read from. */
export interface IHumanDigitBone {
  readonly bone: string;
  readonly parent: string | null;

  /** Place of the joint in the frame of its parent. */
  readonly rest: { readonly translation: IAutoMovieVector3 };

  /** Turn that carries +Y onto the bone, read where the next joint is not selected. */
  readonly anatomicalToRest?: { readonly rotation: IAutoMovieQuaternion };
}
