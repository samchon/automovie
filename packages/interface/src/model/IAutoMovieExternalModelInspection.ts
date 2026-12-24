import type { IAutoMovieExternalMotionInspection } from "../motion/retarget/IAutoMovieExternalMotionInspection";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieExternalModelIngestProfile } from "./AutoMovieExternalModelIngestProfile";
import type { AutoMovieExternalModelResourceResolver } from "./AutoMovieExternalModelResourceResolver";
import type { IAutoMovieExternalModelResource } from "./IAutoMovieExternalModelResource";
import type { IAutoMovieImportedHumanoidBone } from "./IAutoMovieImportedHumanoidBone";

/**
 * What the bytes of an external model hold, read for one use.
 *
 * `AutoMovieIngestExternalModel.inspectBytes` reads a file around the parts that
 * break its format and names each one in `findings`, with whatever the file lacks
 * for the profile. The result is new and keeps no reference to the bytes. It does
 * not certify complete glTF validity or image decoding.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieExternalModelInspection {
  /** The use that the caller read the file for. */
  profile: AutoMovieExternalModelIngestProfile;

  /**
   * `vrm` for a file that names the extension `VRM` or `VRMC_vrm`, otherwise the
   * container that its bytes show. The label alone does not prove VRM metadata.
   */
  format: "gltf" | "glb" | "vrm";

  /** Version of glTF by whose rules the file was read. */
  version: "2.0";

  /** Lengths of the declared top-level arrays; an absent array counts zero. */
  counts: IAutoMovieExternalModelInspection.ICounts;

  /**
   * Union of `extensionsUsed` and the root `extensions` keys, deduplicated and
   * sorted in code-unit order.
   */
  extensions: string[];

  /**
   * Sidecar buffers and images, one entry per distinct URI, sorted by URI in
   * code-unit order.
   */
  resources: IAutoMovieExternalModelResource[];

  /**
   * Humanoid slots found under the profile; empty for the static and motion
   * profiles. `gltf-humanoid-v1` reads joint names under the naming convention
   * that fits the rig best and lists skin joints in node order, first node per
   * slot. `vrm-humanoid-v1` lists the VRM declaration, with VRM 0.x thumb names
   * migrated to VRM 1.0 slots. A required bone that is missing is a finding.
   */
  humanoidBones: IAutoMovieImportedHumanoidBone[];

  /**
   * Slots that several skin joints claim by name, present only when there is
   * one. `humanoidBones` holds the first joint of each.
   */
  humanoidConflicts?: IAutoMovieExternalModelInspection.IConflict[];

  /**
   * Node indices of the joints that move vertices but hold no humanoid slot, in
   * ascending order. Present only when a humanoid profile finds one. A clip on
   * the humanoid slots leaves them at rest.
   */
  unmappedJoints?: number[];

  /**
   * What was mended or left out, what the file lacks for the profile and what may not
   * serve a use. Present only when there is one.
   */
  findings?: IAutoMovieExternalModelInspection.IFinding[];

  /** Normalized takes; present only under `gltf-motion-v1`. */
  motion?: IAutoMovieExternalMotionInspection;
}

/** Parameters and parts of reading an external model. */
export namespace IAutoMovieExternalModelInspection {
  /**
   * A file, the files beside it and the use it is read for, all borrowed.
   *
   * Reading throws only for a file with nothing to read, such as another format.
   */
  export interface IProps {
    /**
     * Name of the source, repeated in `motion.path`. No file is opened by it, and the
     * bytes tell the format.
     */
    path: string;

    /**
     * Complete container bytes, borrowed unchanged until inspection returns or
     * throws.
     */
    bytes: Uint8Array;

    /**
     * One of `AutoMovieExternalModelIngestProfile`. Any other text throws.
     */
    profile: string;

    /**
     * Synchronous resolver called once per external buffer or image
     * declaration, including repeated URIs. Returns borrowed exact bytes, or
     * `null` for unavailable data; omission also means unavailable. Keep
     * returned bytes stable through inspection. Thrown errors propagate; ingest
     * performs no fetch or URI caching.
     */
    resolveResource?: AutoMovieExternalModelResourceResolver;
  }

  /** One observation about the file. */
  export interface IFinding {
    /** JSON path in the file. */
    path: string;

    /** What was found and how it was read. */
    reason: string;
  }

  /** Skin joints whose names claim one humanoid slot. */
  export interface IConflict {
    /** The claimed slot. */
    bone: AutoMovieHumanoidBone;

    /**
     * Claiming node indices in ascending order.
     *
     * @minItems 2
     */
    nodes: number[];
  }

  /**
   * Lengths of the container's declared top-level glTF arrays; an absent array
   * counts zero.
   */
  export interface ICounts {
    /** Number of `nodes` entries. */
    nodes: number;

    /** Number of `meshes` entries. */
    meshes: number;

    /** Number of `skins` entries. */
    skins: number;

    /** Number of `animations` entries, read even when no motion is inspected. */
    animations: number;
  }
}
