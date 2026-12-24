import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanInput,
  IAutoMovieHumanJointTable,
  IAutoMovieHumanPoseProjection,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";

/** One named articulated pose instant for polygon-man visual debugging. */
export interface IHumanPolygonPoseCase {
  /** Stable identifier shown in capture captions and alignment logs. */
  readonly name: string;

  /** Short description of the pose and which joints it tests. */
  readonly description: string;

  /** Canonical humanoid joint rotations applied to the shared rig. */
  readonly pose: Omit<IAutoMoviePose, "skeleton">;

  /** Optional matching clinical pose for checking `human.kinematics`. */
  readonly clinical?: IAutoMovieHumanInput.IPose;
}

/** One relative length edit applied to a synthetic `bones.T` station. */
export interface IHumanPolygonBoneEdit {
  /** Joint whose directed bone segment length is changed. */
  readonly joint: AutoMovieHumanJointName;

  /** Signed change in metres added to the nominal segment length. */
  readonly deltaMetres: number;
}

/** One shared-skeleton joint placed in canonical world metres (+X left, +Y up, +Z forward). */
export interface IHumanPolygonResolvedJoint {
  readonly bone: AutoMovieHumanJointName;
  readonly parent: AutoMovieHumanJointName | null;
  readonly carrier: IAutoMovieModelProducts.IHumanoid["joints"][number]["carrier"];
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
  readonly tip: IAutoMovieVector3 | null;
  readonly restLength: number;
}

/** Complete polygon and shared-skeleton bundle read from one compiler session. */
export interface IHumanPolygonCompiled {
  readonly id: string;
  readonly label: string;
  readonly skeleton: IAutoMovieHumanSharedSkeleton;
  readonly humanoid: IAutoMovieModelProducts.IHumanoid;
  readonly bind: readonly IAutoMovieHumanBindBone[];
  readonly jointTable: IAutoMovieHumanJointTable;
  readonly rings: AutoMovieHumanModel.IRings;

  /** Resolve canonical rig bones for a pose on `humanoid.skeleton`. */
  resolveRig: (pose?: IAutoMoviePose) => IAutoMovieResolvedBones;

  /** Project resolved rig bones into Human-frame polygon placements. */
  displayPlacements: (
    resolved: IAutoMovieResolvedBones,
  ) => IAutoMovieHumanBonePlacement[];

  /** Project the SAME resolved rig bones into every shared-skeleton joint and tip. */
  resolveSharedJoints: (
    resolved: IAutoMovieResolvedBones,
  ) => readonly IHumanPolygonResolvedJoint[];

  /** Read compiler-owned `polygonModules` for vertex cross-validation. */
  polygonModules: (
    pose?: IAutoMoviePose,
  ) => readonly IAutoMovieModelProducts.IPolygonModule[];

  /** Read compiler-owned clinical `kinematics` for joint-table cross-validation. */
  kinematics: (
    pose: IAutoMovieHumanInput.IPose,
  ) => IAutoMovieHumanPoseProjection;

  /** Close the underlying compiler session. */
  close: () => void;
}

/** One bone whose polygon pivot diverged from its shared-skeleton joint. */
export interface IHumanPolygonPivotMismatch {
  readonly bone: AutoMovieHumanJointName;
  readonly distanceMetres: number;
  readonly skeletonPosition: IAutoMovieVector3;
  readonly polygonPosition: IAutoMovieVector3;
}

/** Quantitative validation result for one pose of the polygon figure. */
export interface IHumanPolygonAlignmentReport {
  readonly subject: string;
  readonly poseName: string;
  readonly sharedBoneCount: number;
  readonly humanoidCarrierCount: number;
  readonly emittedPartCount: number;
  readonly ringModuleCount: number;
  readonly allRingsOctagonal: boolean;
  readonly flatShadedClay: boolean;
  readonly totalVertices: number;
  readonly totalTriangles: number;
  readonly maxPivotErrorMetres: number;
  readonly maxBoneLengthDriftMetres: number;
  readonly maxModuleVertexErrorMetres: number;
  readonly pivotMismatches: readonly IHumanPolygonPivotMismatch[];
  readonly boneLengths: Readonly<Record<string, number>>;
  readonly failures: readonly string[];
}
