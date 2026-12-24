import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { AutoMovieGltfMotionInterpretationProfile } from "../profile/AutoMovieGltfMotionInterpretationProfile";
import type { IAutoMovieExternalMotionNodeInspection } from "./IAutoMovieExternalMotionNodeInspection";

/**
 * Animations read from one exact glTF, GLB or VRM byte revision, in new mutable
 * arrays. Adoption requires the unmodified result.
 */
export interface IAutoMovieExternalMotionInspection {
  /** Name of the source, as given, repeated for adoption checks. */
  path: string;

  /** Length of the inspected container bytes, excluding sidecars. */
  byteLength: number;

  /** The fixed interpretation every node and track is read under. */
  interpretation: AutoMovieGltfMotionInterpretationProfile;

  /** Every node in source order with its hierarchy and rest basis. */
  nodes: IAutoMovieExternalMotionNodeInspection[];

  /** The node ids in source order, for an explicit source-rig mapping. */
  nodeIds: string[];

  /**
   * One clip clip_{index} per animation in source order, tracks in channel
   * order, FLOAT keyframes copied exactly, duration the latest keyframe time in
   * seconds, and loop false. Empty for a file without an animation. A channel that
   * breaks the format is mended or left out, which a finding of the reading tells.
   */
  takes: IAutoMovieClip[];
}
