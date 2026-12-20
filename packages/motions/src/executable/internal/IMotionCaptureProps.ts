import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanSkeleton,
  IAutoMoviePhysicalProfile,
  IAutoMovieMark,
  IAutoMovieMotionHumanMotionCaptureOverlays,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One motion case as the draw page receives it: everything the page needs to
 * draw the case, computed in Node where the case is built and judged, and
 * handed over as JSON before the page loads.
 *
 * A case's performers are functions of time, which cannot cross into the page,
 * so each is sampled at the case's own instants and on its video frame grid.
 * The capture request names its stills with `at`. Points are world metres of
 * the canonical frame (+Y up), colours sRGB hex.
 */
export interface IMotionCaptureProps
  extends Partial<IAutoMovieMotionHumanMotionCaptureOverlays> {
  /*
   * The case's name, which is the subject's name.
   */
  name: string;

  /*
   * Frames per second of the case's grid.
   */
  fps: number;

  /*
   * Running time in seconds, a whole number of grid frames past the last
   * instant.
   */
  end: number;

  /*
   * The seconds the figures are posed at: the case's instants in its order,
   * then the grid's other frames; `poses` align with them.
   */
  times: number[];

  /*
   * The instants drawn, each named by the case's label, as
   * `planMotionCaptureInstants` plans them.
   */
  instants: IMotionCapturePropsInstantsItem[];

  /*
   * Width and height in pixels of every still.
   */
  raster: IMotionCapturePropsRaster;

  /*
   * Solid figures.
   */
  performers: IMotionCaptureProps.IFigure[];

  /** Spherical props, with their displayed centres aligned with `times`. */
  spheres?: IMotionCaptureProps.ISphere[];

  /*
   * Moving rigid props, each placed at every grid and case instant.
   */
  solids?: IMotionCaptureProps.ISolid[];

  /*
   * Translucent figures.
   */
  ghosts: (IMotionCaptureProps.IFigure & IMotionCapturePropsGhostsItem)[];

  /** Prepared world-space overlay marks, when supplied by the case planner. */
  marks: IAutoMovieMark[];

  /*
   * Static boxes the figures meet, such as a bag or a seat: centre and half
   * extents, metres.
   */
  boxes: IMotionCapturePropsBoxesItem[];
}

export namespace IMotionCaptureProps {
  /** A sampled spherical prop. */
  export interface ISphere {
    id: string;
    radius: number;
    color: number;
    centres: IAutoMovieVector3[];
  }

  /*
   * A rigid prop's shapes and its frame at every instant of `times`.
   */
  export interface ISolid {
    id: string;
    color: number;
    shapes: IAutoMoviePhysicalShape[];
    frames: IAutoMovieRigidTransform[];
  }

  /*
   * One figure: its body, its colour and its pose at every instant.
   */
  /** Compiler products retained in the same bind order as each posed sample. */
  export interface IBody {
    readonly bones: readonly IAutoMovieHumanBindBone[];
    readonly profile: IAutoMoviePhysicalProfile;
  }

  export type IPose = Pick<IAutoMovieHumanSkeleton.IOutput, "posed" | "compression">;

  export interface IFigure {
    /*
     * Stable id, the figure's object name.
     */
    id: string;

    /*
     * The measured polygon bind and collision profile.
     */
    body: IBody;

    /*
     * SRGB hex colour of every part, or null for clay.
     */
    color: number | null;

    /*
     * The world polygon placement at each of the case's seconds, in their order.
     */
    poses: IPose[];
  }
}

/*
 * The record of `IMotionCapturePropsBoxesItem`'s site.
 */
type IMotionCapturePropsBoxesItem = {
  centre: IAutoMovieVector3;
  half: IAutoMovieVector3;
  color: number;
};

/*
 * The record of `IMotionCapturePropsGhostsItem`'s site.
 */
type IMotionCapturePropsGhostsItem = {
  /*
   * Opacity in (0, 1].
   */
  opacity: number;
};

/*
 * The record of `IMotionCapturePropsRaster`'s site.
 */
type IMotionCapturePropsRaster = { width: number; height: number };
/*
 * The record of `IMotionCapturePropsInstantsItem`'s site.
 */
type IMotionCapturePropsInstantsItem = { time: number; label: string };
