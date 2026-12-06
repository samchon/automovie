import type { IAutoMovieCompiledFilmEffect } from "../production/IAutoMovieCompiledFilmEffect";
import type { IAutoMovieFilmTimeline } from "../production/IAutoMovieFilmTimeline";
import type { IAutoMovieProductionDesign } from "../production/IAutoMovieProductionDesign";
import type { IAutoMovieProductionAudioAssetIdentity } from "./IAutoMovieProductionAudioAssetIdentity";
import type { IAutoMovieProductionRenderChunk } from "./IAutoMovieProductionRenderChunk";
import type { IAutoMovieProductionRenderRuntimeIdentity } from "./IAutoMovieProductionRenderRuntimeIdentity";
import type { IAutoMovieProductionRenderTier } from "./IAutoMovieProductionRenderTier";

/**
 * One tier's render plan, containing its output frame ranges and non-video
 * tracks.
 *
 * `AutoMovieRenderFilm.planProductionJob` builds it from supplied timeline and
 * runtime inputs. Proxy and final plans share `editFingerprint` and differ in
 * tier, projected frame format, frame count and chunks. Current repository
 * callers are planner tests; a maintained application does not acquire,
 * validate or execute stored plans through this record.
 */
export interface IAutoMovieProductionRenderJobPlan {
  /** Plan schema version. */
  version: 4;

  /** Production id, which namespaces every slot and output path. */
  productionId: string;

  /** The timeline's compiler input fingerprint, shared by every capture. */
  compileFingerprint: string;

  /** Digest of the builder-owned film edit, equal for proxy and final. */
  editFingerprint: string;

  /** Capture and encoder identity every chunk renders under. */
  runtimeIdentity: IAutoMovieProductionRenderRuntimeIdentity;

  /** Proxy or final tier; final is scale one and step one. */
  tier: IAutoMovieProductionRenderTier;

  /** The production's own full-quality raster and frame clock. */
  sourceFrameFormat: IAutoMovieProductionDesign["frameFormat"];

  /** Raster and frame clock of the tier output, projected from the source. */
  frameFormat: IAutoMovieProductionDesign["frameFormat"];

  /** Number of tier output frames, the timeline length divided by the step. */
  totalFrames: number;

  /** Maximum number of output frames in one chunk; a positive safe integer. */
  chunkFrames: number;

  /**
   * Chunks in deliverable declaration order, each deliverable's ranges in frame
   * order.
   */
  chunks: IAutoMovieProductionRenderChunk[];

  /** Planned non-video tracks; this value does not publish or execute them. */
  tracks: IAutoMovieProductionRenderJobPlan.ITracks;
}

/** Tracks of a render job plan. */
export namespace IAutoMovieProductionRenderJobPlan {
  /** The planned caption, audio and effect tracks beside the video. */
  export interface ITracks {
    /** Canonical WebVTT text of the timeline's caption placements. */
    captions: string;
    /** The timeline's audio placements, copied unchanged. */
    audio: IAutoMovieFilmTimeline["tracks"]["audio"];
    /** Validated identity of every supplied audio asset, sorted by path. */
    audioAssets: IAutoMovieProductionAudioAssetIdentity[];
    /** The current film-global effect runtimes, copied unchanged. */
    effects: IAutoMovieCompiledFilmEffect[];
  }
}
