import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Planting a standing Human's collider soles at the physics handoff
 * (`AutoMovieHumanPhysicalStandingPose.fit`): the turn that sets a foot's heel and
 * forefoot hulls on the floor, the drop that lets the legs reach the planted
 * ankles, and the shank swing that seeds the native fit.
 */
/**
 * One actual collider vertex in its carrier frame.
 */
export interface IHumanPhysicalSoleVertex {
  /**
   * The segment which moves the vertex.
   */
  bone: string;

  /**
   * The vertex relative to the carrier, metres.
   */
  local: IAutoMovieVector3;

  /** Read this vertex in a placed carrier frame. */
  world: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;

  /**
   * The supporting part of the foot when the profile names it.
   */
  region?: "heel" | "forefoot";
}
