import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { AutoMovieExternalModelResourceResolver } from "../../model/AutoMovieExternalModelResourceResolver";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHumanoidRetargetProps } from "../entity/prop/IAutoMovieHumanoidRetargetProps";
import type { IAutoMovieImportedNodeMotionProps } from "../entity/prop/IAutoMovieImportedNodeMotionProps";
import type { IAutoMovieExternalMotionNodeInspection } from "../retarget/IAutoMovieExternalMotionNodeInspection";
import type { IAutoMovieExternalMotionSource } from "../retarget/IAutoMovieExternalMotionSource";
import type { IAutoMovieImportedNodeBoneMapping } from "../retarget/IAutoMovieImportedNodeBoneMapping";

/**
 * Resident source motion in metres, right-handed Y-up space and local seconds.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieMotionImport {
  /** The bytes read and how they were interpreted. */
  reading: IAutoMovieMotionImport.IReading;

  /** Source-local rests and parent links. IDs identify nodes even when names repeat. */
  nodes: IAutoMovieExternalMotionNodeInspection[];

  /** Node clips in file order, empty for a file without one. Each owns its samples. */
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

  /** The identity of one read, measured from the bytes by the reader. */
  export interface IReading {
    /** Container the reader interpreted. */
    format: "gltf" | "vrma" | "bvh";

    /**
     * `sha256:` plus 64 lowercase hex digits of the bytes.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    digest: string;

    /**
     * Number of bytes.
     *
     * @type int64
     * @minimum 1
     */
    byteLength: number;

    /** Files the source refers to, in the order they were requested. */
    resources: IResource[];

    /** What the caller declared because the file could not. `null` when nothing. */
    options: Pick<IBvh, "metersPerUnit" | "basis"> | null;

    /** What was mended, left out or read otherwise than written. Empty for none. */
    findings: IFinding[];
  }

  /** One observation about the file. */
  export interface IFinding {
    /** Place in the file. */
    path: string;

    /** What was found and how it was read. */
    reason: string;
  }

  /** One file a source refers to. */
  export interface IResource {
    /** URI as the source writes it. */
    uri: string;

    /**
     * `sha256:` plus 64 lowercase hex digits of the bytes supplied for it.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    digest: string;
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
      "reading" | "nodes" | "takes" | "expressions" | "lookAt"
    >;

    /**
     * The pinned file the bytes must match, with the conversion that produced it
     * when the performance arrived in another format. Absent when the production
     * pins none.
     */
    file?: IAutoMovieExternalMotionSource;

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

    /** What the motion was converted from. */
    receipt: IReceipt;
  }

  /** The inputs that decide a converted motion. */
  export interface IReceipt {
    /**
     * `sha256:` digest of what was read, what was chosen and what came out: the
     * nodes, the take, the expressions and gaze, the mapping, the tolerance, the
     * sample rate, and the converted skeleton and motion. Equal keys give equal
     * motion. The bytes and the path are not in it.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    key: string;

    /** Copy of the source's reading. */
    reading: IReading;

    /** Copy of the pinned file, or `null` when the selection named none. */
    file: IAutoMovieExternalMotionSource | null;

    /** Converted take. */
    take: string;

    /** Copy of the confirmed mapping. */
    mapping: IAutoMovieImportedNodeBoneMapping[];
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
