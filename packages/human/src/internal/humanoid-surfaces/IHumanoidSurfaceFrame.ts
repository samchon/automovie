import type { IAutoMovieVector3 } from "@automovie/interface";

/** A place on the skin of a person, in the frame of the bone that carries it at rest. */
export interface IHumanoidSurfaceFrame {
  /** The bone it rides. */
  bone: string;

  /** Point from the joint of the bone, metres. */
  point: IAutoMovieVector3;

  /** Outward unit normal. */
  normal: IAutoMovieVector3;

  /** Radius about the point that still belongs to the region, metres. */
  radius?: number;
}
