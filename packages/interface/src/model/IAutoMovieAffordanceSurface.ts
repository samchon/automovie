import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieRigSurfaceLine } from "../rig/IAutoMovieRigSurfaceLine";
import type { IAutoMovieRigSurfacePatch } from "../rig/IAutoMovieRigSurfacePatch";
import type { IAutoMovieRigSurfacePoint } from "../rig/IAutoMovieRigSurfacePoint";

/** The surface at which a place of a model touches, with where it lies in that place. */
export type IAutoMovieAffordanceSurface =
  | IAutoMovieAffordanceSurface.IPoint
  | IAutoMovieAffordanceSurface.ILine
  | IAutoMovieAffordanceSurface.IPatch;
export namespace IAutoMovieAffordanceSurface {
  /** Where a surface lies. */
  export interface ILaid {
    /**
     * Its frame in the frame of the contact, with `+Y` outward of the surface. What the
     * contact `holds` counts in the same axes. Absent, it is the frame of the contact.
     */
    frame?: IAutoMovieRigidTransform;
  }

  /** A single point. */
  export interface IPoint extends IAutoMovieRigSurfacePoint, ILaid {}

  /** An edge or a round bar. */
  export interface ILine extends IAutoMovieRigSurfaceLine, ILaid {}

  /** A flat face. */
  export interface IPatch extends IAutoMovieRigSurfacePatch, ILaid {}
}
