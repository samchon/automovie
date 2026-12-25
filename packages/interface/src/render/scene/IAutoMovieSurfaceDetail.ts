import type { IAutoMovieDeliveryCrop } from "../../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieResolvedCamera } from "../../cinematics/IAutoMovieResolvedCamera";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** How finely each drawn surface is taken, chosen from how large the camera shows it. */
export interface IAutoMovieSurfaceDetail {
  /** Largest pixels that a surface may be drawn beside its finest level. */
  readonly pixels: number;

  /** Seconds for which the present approach and turn of the camera are carried on. */
  readonly lookahead: number;

  /** Surfaces that may take a finer level in one call. A cut has no such limit. */
  readonly promotions: number;

  /**
   * How long a coarser level must have sufficed before a surface takes it, one level
   * at a time, and the share of `pixels` that it must keep to meanwhile.
   */
  readonly demotion: { readonly seconds: number; readonly share: number };
}
export namespace IAutoMovieSurfaceDetail {
  /** One mesh that a surface can be drawn with. */
  export interface ILevel {
    readonly id: string;

    /** Largest certified metres between this level and the finest one. */
    readonly drift: number;
  }

  /** The camera a frame is drawn through. */
  export interface ICamera {
    /** World placement, looking down local -Z. */
    readonly camera: IAutoMovieResolvedCamera;

    /** Vertical field of view of the whole gate, degrees. */
    readonly fovY: number;

    /** Width over height of the whole gate. */
    readonly aspect: number;

    /** Near plane, metres. */
    readonly near: number;

    /** Far plane, metres. */
    readonly far: number;

    /** The delivered window of the gate. Absent: the whole gate. */
    readonly crop?: IAutoMovieDeliveryCrop;

    /** Height of the drawn picture in pixels, of the window when there is one. */
    readonly height: number;
  }

  /** One surface that is shown, such as a flag, a rope, a tree or what a person wears. */
  export interface IItem {
    readonly id: string;

    /** World sphere around the surface at every level, metres. */
    readonly sphere: { readonly center: IAutoMovieVector3; readonly radius: number };

    /**
     * From the finest to the coarsest. A surface with one level or none is always
     * drawn as it is.
     */
    readonly levels: readonly ILevel[];
  }

  /** One frame of planner input. */
  export interface IProps {
    readonly camera: ICamera;

    /** The surfaces that are shown. Their order does not change the plan. */
    readonly items: readonly IItem[];

    /** The state of the preceding call, or null at the first frame and after a cut. */
    readonly previous: IState | null;

    /** Seconds since the preceding call. */
    readonly elapsed: number;
  }

  /** What one call hands to the next, by the id of the surface. */
  export interface IState {
    readonly items: Readonly<Record<string, IItemState>>;
  }

  export interface IItemState {
    /** Index of the level in use. */
    readonly level: number;

    /** Seconds for which a coarser level would have sufficed. */
    readonly eased: number;

    /** The sphere's centre in the camera's frame. */
    readonly center: IAutoMovieVector3;
  }

  /** The level chosen for one surface. */
  export interface IChoice {
    readonly id: string;

    /** Whether the surface can be in the picture now or within the lookahead. */
    readonly visible: boolean;

    /** Diameter of the sphere on the drawn picture, pixels. */
    readonly projectedPixels: number;

    /** Index of the level to show, zero for the finest. */
    readonly level: number;

    /** Largest pixels between this level and the finest one on the picture. */
    readonly errorPixels: number;
  }

  export interface IPlan {
    /** One choice per given surface, in the given order. */
    readonly items: readonly IChoice[];
    readonly state: IState;
  }
}
