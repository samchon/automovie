import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { AutoMovieExternalModelResourceResolver } from "../../model/AutoMovieExternalModelResourceResolver";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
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

  /** Nodes that carry expression weights. Present only when a VRMA declares one. */
  expressions?: IAutoMovieMotionImport.IExpression[];

  /** Declared VRMA gaze. */
  lookAt?: IAutoMovieMotionImport.ILookAt;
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

  /** Access to the files a glTF or VRMA source refers to. */
  export interface IGltf {
    /** Returns a sidecar buffer's bytes, or `null` when unavailable. */
    resolveResource?: AutoMovieExternalModelResourceResolver;
  }

  /** One VRM expression. The X translation of its node is the weight, clamped to [0, 1]. */
  export interface IExpression {
    /** Expression name, unique across both kinds. */
    name: string;

    /** Whether VRM defines the name or the file does. */
    kind: "preset" | "custom";

    /** Node whose X translation holds the weight. */
    node: string;
  }

  /** VRM gaze. The local rotation of its node is the gaze direction, +Z ahead. */
  export interface ILookAt {
    /** Node whose rotation holds the direction, or `null` when undeclared. */
    node: string | null;

    /** Gaze origin in metres from the head bone, or `null` when undeclared. */
    offsetFromHeadBone: IAutoMovieVector3 | null;
  }

  /** An inspected source with an explicitly confirmed node map and take. */
  export interface ISelection extends Pick<
    IAutoMovieImportedNodeMotionProps,
    "motionId" | "tolerance" | "sampleRate"
  > {
    /**
     * Borrow the unmodified result of inspection while converting the take.
     *
     * The rest of every mapped node must hold the VRM T-pose. Its local axes may
     * turn freely.
     */
    source: Pick<
      IAutoMovieMotionImport,
      "nodes" | "takes" | "expressions" | "lookAt"
    >;

    /** Take ID from this source. */
    take: string;

    /** Confirmed one-to-one node-to-bone mapping that includes hips. */
    mapping: readonly IAutoMovieImportedNodeBoneMapping[];

    /** ID of the returned source skeleton. */
    skeleton: string;
  }

  /** Reusable source arguments for Core retargeting. Supply each target and its contact policy separately. */
  export interface IPrepared extends Pick<
    IAutoMovieHumanoidRetargetProps,
    "source" | "motion"
  > {
    /** Source tracks the motion does not carry, in take order. */
    omitted: IOmitted[];
  }

  /** One source track a clinical motion cannot carry. */
  export interface IOmitted {
    /** Animated source node. */
    node: string;

    /** Animated property. */
    path: "translation" | "rotation" | "scale" | "weights";

    /**
     * Why it is left out:
     *
     * - `expression`: the node holds an expression weight.
     * - `lookAt`: the node holds the gaze direction.
     * - `scale`, `weights`: a clinical pose has no such channel.
     * - `translation`: only hips may translate.
     * - `unmapped`: no bone is mapped to the node.
     */
    reason:
      | "expression"
      | "lookAt"
      | "scale"
      | "weights"
      | "translation"
      | "unmapped";
  }
}
