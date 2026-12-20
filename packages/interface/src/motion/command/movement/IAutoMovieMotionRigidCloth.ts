import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieModelAnchor } from "../../../model/declaration/IAutoMovieModelAnchor";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** A pinned cloth the loose bodies run into. */
export interface IAutoMovieMotionRigidCloth {
  /** Supplied indexed data or a panel of an already placed textile. */
  readonly domain: IAutoMovieIndexedSoftCloth | IAutoMovieMotionRigidCloth.IPanel;

  /** The film second of the initial state. */
  readonly start: number;

  /** Resolve fixed and moving targets on the integration clock, including step zero. */
  readonly pins: readonly IAutoMovieMotionRigidCloth.IPin[];
}

export namespace IAutoMovieMotionRigidCloth {
  /** Read panel dimensions, placement and areal mass from the prop's model. */
  export interface IPanel {
    readonly type: "panel";
    readonly prop: string;
    readonly part: IAutoMovieModelAnchor.IPart;
    /**
     * Particle count along the local X axis.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly columns: number;
    /**
     * Particle count along the local Z axis.
     *
     * @minimum 2
     * @multipleOf 1
     */
    readonly rows: number;
    /** The compiler obtains the required step count from the declared time span. */
    readonly solver: Omit<IAutoMovieIndexedSoftCloth.ISolver, "maxSteps">;
  }

  export interface IPin {
    /** Physical index in supplied data or an exact corner of a generated panel. */
    readonly particle: number | IAutoMovieMotionRigidCloth.ICorner;
    /** Hold the placed rest point when absent. A live frame follows its source. */
    readonly target?: IAutoMovieMotionFrameTarget;
  }

  export interface ICorner {
    readonly u: 0 | 1;
    readonly v: 0 | 1;
  }
}
