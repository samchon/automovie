import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSharedSkeleton,
} from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../typings/IAutoMovieHumanSegmentFrame";
import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IPrepareHumanSkinOptions } from "./IPrepareHumanSkinOptions";

/**
 * A neutral skin registered on the skeleton of its person.
 *
 * The mesh and the segment frames share the skin's space: +X forward, +Y up and
 * +Z anatomical right.
 */
export interface IRegisteredHumanConstruction {
  /** The skeleton of the person. */
  readonly skeleton: IAutoMovieHumanSharedSkeleton;

  /** Stations of the same skeleton in the posture of the mesh. They place the joints. */
  readonly bind: readonly IAutoMovieHumanSharedSkeleton.ILine[];

  /**
   * The neutral surface in metres. Vertices share an index across a seam, so two
   * of them at one place are the two sides of a closed fissure.
   */
  readonly mesh: IAutoMovieConstructionRealization.IMesh;

  /** Segment frames of the midline and the right side, millimetres. */
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  /** Segment frames of the left side by the names of the right one. */
  readonly leftFrames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  readonly options: IPrepareHumanSkinOptions;
}

export namespace IRegisteredHumanConstruction {
  /** Preserve the source precision without retaining millions of boxed chart entries. */
  export interface IPacked extends Omit<IRegisteredHumanConstruction, "mesh"> {
    readonly mesh: {
      readonly positions: Float64Array;
      readonly indices: Uint32Array;
      readonly coordinates: Float64Array;
      readonly owners: IRegisteredHumanConstruction["mesh"]["owners"];
      /** Optional exact sagittal vertex partner map supplied directly by the surface builder. */
      readonly partners?: Int32Array;
      /** Anatomically ordered physical rows, before any chart splits. */
      readonly boundaries?: Readonly<Record<string, Int32Array>>;
      /** Names of paths whose ends do not join. */
      readonly openBoundaries?: ReadonlySet<string>;
      /** Paired margins and their directed subdivisions in physical mesh rows. */
      readonly net?: IHumanSurfaceNet;
    };
  }
}
