import type { IAutoMovieExternalMotionInspection } from "../motion/retarget/IAutoMovieExternalMotionInspection";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieExternalModelIngestProfile } from "./AutoMovieExternalModelIngestProfile";
import type { AutoMovieExternalModelResourceResolver } from "./AutoMovieExternalModelResourceResolver";
import type { IAutoMovieExternalModelResource } from "./IAutoMovieExternalModelResource";
import type { IAutoMovieImportedHumanoidBone } from "./IAutoMovieImportedHumanoidBone";

/**
 * Byte-level facts the external-model builder accepts before materializing a
 * source.
 *
 * `AutoMovieIngestExternalModel.inspectBytes` admits resident bytes against the
 * selected profile and allocates this mutable result without retaining
 * container or sidecar storage. These facts do not certify complete glTF
 * validity or image decoding.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export interface IAutoMovieExternalModelInspection {
  /** Profile the caller selected and the inspection enforced. */
  profile: AutoMovieExternalModelIngestProfile;

  /**
   * Container family: `vrm` for a `.vrm` suffix or an extension union
   * containing `VRM` or `VRMC_vrm`, otherwise `gltf` or `glb` by suffix. The
   * label alone does not prove VRM metadata.
   */
  format: "gltf" | "glb" | "vrm";

  /** GlTF asset version; only 2.0 is accepted. */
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
   * Humanoid slots the profile proved; empty for the static and motion
   * profiles. `gltf-humanoid-v1` reads joint names under the naming convention
   * that fits the rig best and lists skin joints in node order, first node per
   * slot. `vrm-humanoid-v1` lists the VRM declaration, with VRM 0.x thumb names
   * migrated to VRM 1.0 slots. Its required bones are present and follow the VRM
   * bone hierarchy.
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
   * What was read but may not serve a use, such as a figure that was turned to face
   * +Z. Present only when there is one.
   */
  findings?: IAutoMovieExternalModelInspection.IFinding[];

  /** Normalized takes; present only under `gltf-motion-v1`. */
  motion?: IAutoMovieExternalMotionInspection;
}

/** Parameters of the synchronous resident-byte inspection gate. */
export namespace IAutoMovieExternalModelInspection {
  /**
   * Borrowed container and sidecar access for one explicit admission profile.
   *
   * The inspector throws on its first container, structural, resource or
   * profile violation; it repairs no data.
   */
  export interface IProps {
    /**
     * Source identity whose case-insensitive `.gltf`, `.glb` or `.vrm` suffix
     * selects decoding; no file is opened or path normalized.
     */
    path: string;

    /**
     * Complete container bytes, borrowed unchanged until inspection returns or
     * throws.
     */
    bytes: Uint8Array;

    /**
     * Required profile spelling; values outside
     * `AutoMovieExternalModelIngestProfile` are rejected.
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

  /** One observation about a legal file. */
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
