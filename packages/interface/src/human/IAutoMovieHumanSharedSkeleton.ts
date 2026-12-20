import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieSkinHelperBone } from "../skeleton/AutoMovieSkinHelperBone";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";

/**
 * One T-pose for both drawings.
 *
 * Use right-handed metres, +Y up, +Z forward, +X left. Parent-first
 * composition follows Momentum's momentum/character/skeleton_state.cpp:86–121.
 */
export interface IAutoMovieHumanSharedSkeleton {
  /** Anatomical joints in parent-first order, including eyes and jaw. */
  readonly bones: readonly IAutoMovieHumanSharedSkeleton.IBone[];
  /** Additional face helpers. Limb rolls belong to the skin binding. */
  readonly helpers: readonly IAutoMovieHumanSharedSkeleton.IHelper[];
  /** The original stations needed to build a skin in another process. */
  readonly centerlines: readonly IAutoMovieHumanSharedSkeleton.ILine[];
}

export namespace IAutoMovieHumanSharedSkeleton {
  /** One anatomical joint, independent of any exchange skeleton mapping. */
  export interface IBone {
    /** Anatomical identity. */
    readonly bone: AutoMovieHumanJointName;
    /** Preceding joint or null for the root. */
    readonly parent: AutoMovieHumanJointName | null;
    /** Joint to parent in T-pose, with identity rotation and unit scale. */
    readonly rest: IAutoMovieTransform;
    /** Metres between the bone's defining centres. Coincident pivots may share a station. */
    readonly length: number;
    /** Anatomical coordinates to canonical joint coordinates at rest. */
    readonly anatomicalToRest: IAutoMovieTransform;
  }

  /** A face pivot with no mesh dependency. */
  export interface IHelper {
    /** Stable face joint id. */
    readonly bone: AutoMovieSkinHelperBone;
    /** Anatomical joint or earlier face helper. */
    readonly parent: AutoMovieHumanJointName | AutoMovieSkinHelperBone;
    /** Helper to parent, in metres with unit scale. */
    readonly rest: IAutoMovieTransform;
  }

  /** Ordered anatomical path. Blender blenkernel/intern/curve_poly.cc:29–122. */
  export interface ILine {
    /** Path identity including digit number where applicable. */
    readonly id: string;
    /** Body branch whose station order follows its proximal to distal direction. */
    readonly region: "trunk" | "neck" | "cranium" | "arm" | "leg" | "foot" | "finger" | "toe";
    /** Null for a central path. */
    readonly side: "left" | "right" | null;
    /** Noncoincident successive positions. */
    readonly stations: readonly IAutoMovieHumanSharedSkeleton.IStation[];
  }

  /** Transported frame, following three.js src/extras/core/Curve.js:338–418. */
  export interface IStation {
    /** Landmark name within the path. */
    readonly id: string;
    /** Position in canonical metres before rest conversion. */
    readonly position: IAutoMovieVector3;
    /** Forward unit tangent along the line. */
    readonly tangent: IAutoMovieVector3;
    /** Perpendicular unit reference transported from the anatomical datum. */
    readonly transverse: IAutoMovieVector3;
    /** Empty at interpolation samples. Several controls may share a pivot. */
    readonly joints: readonly AutoMovieHumanJointName[];
    /** Face helper pivots located at this station, if any. */
    readonly helpers: readonly AutoMovieSkinHelperBone[];
  }
}
