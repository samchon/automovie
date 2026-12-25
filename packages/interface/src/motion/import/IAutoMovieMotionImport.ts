import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieTransform } from "../../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieExternalModelResourceResolver } from "../../model/AutoMovieExternalModelResourceResolver";
import type { IAutoMovieExternalMotionNodeInspection } from "../retarget/IAutoMovieExternalMotionNodeInspection";
import type { IAutoMovieExternalMotionSource } from "../retarget/IAutoMovieExternalMotionSource";

/** Resident source motion of any body in metres, right-handed Y-up space and local seconds. */
export interface IAutoMovieMotionImport {
  /** The bytes read and how they were interpreted. */
  reading: IAutoMovieMotionImport.IReading;

  /** Source-local rests and parent links. IDs identify nodes even when names repeat. */
  nodes: IAutoMovieExternalMotionNodeInspection[];

  /** Node clips in file order, empty for a file without one. Each owns its samples. */
  takes: IAutoMovieClip[];

  /** What the file itself says about its nodes. */
  declared: IAutoMovieMotionImport.IDeclared;
}

/** File interpretation and the record from which a rig is fitted. */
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

  /**
   * What a file declares of its nodes, as proposals for the map of a fit. All is empty
   * where the format or the file declares nothing. No name of a node is guessed at.
   */
  export interface IDeclared {
    /** Nodes with the name of the joint that they stand for, such as a bone of VRM. */
    pairs: IDeclaredPair[];

    /** Numbers of a track that have a meaning of their own, such as a VRM expression. */
    channels: IDeclaredChannel[];

    /** The gaze, or `null` when none is declared. */
    gaze: IGaze | null;
  }

  /** One node and the joint that the file says it is. */
  export interface IDeclaredPair {
    /** Node ID. */
    from: string;

    /** Name of the joint in the words of the format. */
    name: string;
  }

  /** One number of a track with its name. */
  export interface IDeclaredChannel {
    /** Node ID. */
    node: string;

    /** Which track of it. */
    path: "translation" | "weights";

    /**
     * Which number of it, from 0.
     *
     * @type uint
     */
    component: number;

    /** Name that the file gives it, unique in the file. */
    name: string;
  }

  /** VRM gaze. The local rotation of its node is the gaze direction, +Z ahead. */
  export interface IGaze {
    /** Node whose rotation holds the direction, or `null` when undeclared. */
    node: string | null;

    /** Gaze origin in metres from the head bone, or `null` when undeclared. */
    offsetFromHeadBone: IAutoMovieVector3 | null;
  }

  /** One take of an inspected source. */
  export interface ISelection {
    /** Borrow the result of inspection for the call. */
    source: IAutoMovieMotionImport;

    /**
     * The pinned file the bytes should match, with the conversion that produced it
     * when the performance arrived in another format. Absent when the production
     * pins none.
     */
    file?: IAutoMovieExternalMotionSource;

    /** Take ID from this source. */
    take: string;
  }

  /**
   * One take of a file, ready to be fitted to any number of rigs.
   *
   * `clip` and `links` are arguments of the fit as they stand. The author states the
   * map, for which `declared` holds proposals.
   */
  export interface IPrepared {
    /** The take with its tracks as the file states them. */
    readonly clip: IAutoMovieClip;

    /** Every node of the file, those above the moving ones and static helpers too. */
    readonly links: readonly ILink[];

    /** What the file declares of them. */
    readonly declared: IDeclared;

    /** What the record was made from. */
    readonly receipt: IReceipt;

    /** What does not agree with the selection, and what was taken instead. Empty for none. */
    readonly findings: readonly IFinding[];
  }

  /** One node of the file as a link of the recorded body. */
  export interface ILink {
    /** Node ID, by which the tracks name it. */
    readonly id: string;

    /** ID of the node that carries it, or `null` for a topmost one. */
    readonly parent: string | null;

    /** Its rest in its parent, metres. */
    readonly rest: IAutoMovieTransform;
  }

  /** The inputs of a prepared take. */
  export interface IReceipt {
    /**
     * `sha256:` digest of the links and tracks. Equal keys give equal motion on any
     * rig. The bytes, the path and the names are not in it.
     *
     * @pattern ^sha256:[0-9a-f]{64}$
     */
    key: string;

    /** Copy of the source's reading. */
    reading: IReading;

    /** Copy of the pinned file, or `null` when the selection named none. */
    file: IAutoMovieExternalMotionSource | null;

    /** ID of the take. */
    take: string;
  }
}
