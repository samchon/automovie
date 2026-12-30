import type {
  IAutoMovieCompiledModel,
  IAutoMovieGeometry,
  IAutoMovieModelShapeExtrusion,
  IAutoMovieModelShapeTube,
  IAutoMovieMotionBranch,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGrowthTwigs } from "../model-vegetation/IGrowthTwigs";

/** One form in element space, before any occurrence is named or placed. */
export interface IModelForm {
  /** The generating wall on the first sector, before placement in the leaf. */
  readonly strutWall?: IAutoMovieModelShapeTube;
  readonly twigs?: IGrowthTwigs;
  readonly stem?: IAutoMovieMotionBranch;
  /** The line the form runs along, on the first of the forms that do. */
  readonly track?: IModelForm.ITrack;
  readonly sections?: IModelForm.Ends;
  /** The flat ends of a form that is drawn in a frame of its own, in element space like `sections`. */
  readonly ends?: IModelForm.Ends;
  readonly geometry: IAutoMovieGeometry;
  readonly frame: IAutoMovieTransform;
  readonly cell?: IAutoMovieCompiledModel.ICell;
  readonly solid?: IAutoMoviePhysicalShape;
  readonly loose?: boolean;
  readonly volume: number;
  /**
   * One-sided area, square metres, of a surface whose drawing does not have it: a
   * bent strip in flat rows, or one that is drawn twice.
   */
  readonly oneSided?: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
  /** Disjoint generating-face index groups emitted before convex decomposition (#8822). */
  readonly faceGroups?: readonly IModelForm.IFaceGroup[];
}
export namespace IModelForm {
  /** A line read by the way along it, in element space, stored as plain data. */
  export interface ITrack {
    readonly length: number;
    readonly along: IAutoMovieModelShapeExtrusion.ICourse["along"];
  }

  /** Two outlines with equally many corners, one at each end of a cell. */
  export type Ends = readonly [
    { centre: IAutoMovieVector3; points: readonly IAutoMovieVector3[] },
    { centre: IAutoMovieVector3; points: readonly IAutoMovieVector3[] },
  ];

  /** One contiguous triangle index range belonging to a named generating face or paint zone (#8822). */
  export interface IFaceGroup {
    readonly face: string;
    /** Ordinal segment index in `keyedOuter.segments` when generated from a keyed side, omitted on caps (#8852). */
    readonly segmentIndex?: number;
    readonly zoneId?: string;
    readonly material?: string;
    readonly color?: string;
    readonly start: number;
    readonly count: number;
  }
}
