import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One rigid part of a body at rest. */
export interface IHumanoidSurfaceSegment {
  /** Name of the bone that carries it. */
  bone: string;

  /** Place of the bone in the body at rest, metres. */
  neutral: IAutoMovieRigidTransform;

  /** Its solids in the frame of the bone. */
  shapes: readonly IAutoMoviePhysicalShape[];
}
