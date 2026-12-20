import type { IAutoMovieIndexedSoftCloth } from "../../../soft/IAutoMovieIndexedSoftCloth";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionRigidPanel } from "./IAutoMovieMotionRigidPanel";

/** A pinned cloth the loose bodies run into. */
export interface IAutoMovieMotionRigidCloth {
  /** Supplied indexed data or a panel of an already placed textile. */
  readonly domain: IAutoMovieIndexedSoftCloth | IAutoMovieMotionRigidPanel;

  /** The film second of the initial state. */
  readonly start: number;

  /** Resolve fixed and moving targets on the integration clock, including step zero. */
  readonly pins: readonly IAutoMovieMotionRigidCloth.IPin[];
}

export namespace IAutoMovieMotionRigidCloth {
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
