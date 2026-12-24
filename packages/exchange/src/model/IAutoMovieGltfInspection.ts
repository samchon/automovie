import type {
  IAutoMovieClip,
  IAutoMovieExternalModelResource,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

/**
 * What a glTF or GLB file holds, whatever it shows.
 *
 * A part that breaks the rules of the format is mended or left out, and a finding
 * says so. The result shares no storage with the bytes.
 */
export interface IAutoMovieGltfInspection {
  /** Container, told apart by the bytes. */
  format: "gltf" | "glb";

  /** Lengths of the top-level lists. */
  counts: IAutoMovieGltfInspection.ICounts;

  /** Declared extension names, distinct and in code-unit order. */
  extensions: string[];

  /** Sidecar buffers and images, one for each URI, in code-unit order. */
  resources: IAutoMovieExternalModelResource[];

  /**
   * Every node in source order with its local rest. The roots of a VRM 0.x model
   * are turned to face +Z, as a finding says.
   */
  nodes: IAutoMovieGltfInspection.INode[];

  /** Every skin in source order. */
  skins: IAutoMovieGltfInspection.ISkin[];

  /** Joint maps the file declares. Node names give none. */
  mappings: IAutoMovieGltfInspection.IMapping[];

  /** One clip `clip_{index}` for each animation, in source order. */
  takes: IAutoMovieClip[];

  /** What breaks the format or may not serve a use, with its place in the file. */
  findings: IAutoMovieGltfInspection.IFinding[];
}

/** Parts of a glTF inspection. */
export namespace IAutoMovieGltfInspection {
  /** Lengths of the top-level lists; an absent list counts zero. */
  export interface ICounts {
    /** Number of nodes. */
    nodes: number;

    /** Number of meshes. */
    meshes: number;

    /** Number of skins. */
    skins: number;

    /** Number of animations. */
    animations: number;
  }

  /** One node with its local rest, whose scale may be negative or zero. */
  export interface INode extends IAutoMovieExternalMotionNodeInspection {
    /**
     * The declared column-major matrix if `transform` cannot give it back, as with
     * a shear. Otherwise `null`.
     */
    matrix: number[] | null;
  }

  /** One skin and the joints that carry weight. */
  export interface ISkin {
    /** Place in the file. */
    index: number;

    /** Declared name, or `null`. */
    name: string | null;

    /** Node index of every joint that resolves, in the skin's order. */
    joints: number[];

    /** Node indices of the joints that move a vertex, in ascending order. */
    weighted: number[];
  }

  /** One declared map from joint names to nodes. */
  export interface IMapping {
    /** `vrm` for a VRM humanoid, otherwise the name the file gives. */
    vocabulary: string;

    /** The joints, each named once. */
    entries: IMappedJoint[];
  }

  /** One joint name and its node. */
  export interface IMappedJoint {
    /** Joint name in the vocabulary. */
    joint: string;

    /** Node index. */
    node: number;
  }

  /** One observation about a file. */
  export interface IFinding {
    /** JSON path in the file, with the key or vertex where one is meant. */
    path: string;

    /** What was found and how it was read. */
    reason: string;
  }
}
