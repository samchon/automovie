import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieHumanoidRetargetProps } from "../entity/prop/IAutoMovieHumanoidRetargetProps";
import type { IAutoMovieImportedNodeMotionProps } from "../entity/prop/IAutoMovieImportedNodeMotionProps";
import type { IAutoMovieExternalMotionNodeInspection } from "../retarget/IAutoMovieExternalMotionNodeInspection";
import type { IAutoMovieImportedNodeBoneMapping } from "../retarget/IAutoMovieImportedNodeBoneMapping";

/** Resident source motion in metres, right-handed Y-up space and local seconds. */
export interface IAutoMovieMotionImport {
  /** Source-local rests and parent links. IDs identify nodes even when names repeat. */
  nodes: IAutoMovieExternalMotionNodeInspection[];

  /** Node clips in file order. Each take owns its sample storage. */
  takes: IAutoMovieClip[];

  /** Declared VRMA slots or unambiguous proposals from source names. Confirm before use. */
  mapping: IAutoMovieImportedNodeBoneMapping[];
}

/** File interpretation and explicit clinical transfer. */
export namespace IAutoMovieMotionImport {
  /** BVH does not declare a universal length unit or facing. */
  export interface IBvh {
    /**
     * Metres per source length unit, applied to offsets and translations.
     *
     * @exclusiveMinimum 0
     */
    metersPerUnit: number;

    /** Unit rotation from the file's right-handed coordinates to Y-up world axes. Defaults to identity. */
    basis?: IAutoMovieQuaternion;

    /**
     * Maximum number of emitted time and value components across all tracks.
     *
     * @type uint
     * @minimum 1
     */
    maxValues: number;
  }

  /** An inspected source and an explicitly confirmed rig, node map and take. */
  export interface ISelection extends Omit<
    IAutoMovieImportedNodeMotionProps,
    "clip"
  > {
    /** Borrow the unmodified result of inspection while converting the take. */
    source: Pick<IAutoMovieMotionImport, "nodes" | "takes">;

    /** Take ID from this source. */
    take: string;
  }

  /** Reusable source arguments for Core retargeting. Supply each target and its contact policy separately. */
  export interface IPrepared extends Pick<
    IAutoMovieHumanoidRetargetProps,
    "source" | "motion" | "sourceJointAxes" | "sourceRestFrames"
  > {}
}
