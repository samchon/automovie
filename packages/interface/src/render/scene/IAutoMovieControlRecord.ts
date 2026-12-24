import type { IAutoMovieControlRecordCamera } from "../camera/IAutoMovieControlRecordCamera";
import type { IAutoMovieControlRecordDepthInverse } from "../camera/IAutoMovieControlRecordDepthInverse";
import type { IAutoMovieControlRecordDepthLinear } from "../camera/IAutoMovieControlRecordDepthLinear";
import type { IAutoMovieControlRecordDepthRelativeInverse } from "../camera/IAutoMovieControlRecordDepthRelativeInverse";
import type { IAutoMovieControlRecordNormalCamera } from "../camera/IAutoMovieControlRecordNormalCamera";
import type { IAutoMovieDeliveryContentAudit } from "../inspection/IAutoMovieDeliveryContentAudit";
import type { IAutoMovieControlRecordAlbedoBaseColour } from "./IAutoMovieControlRecordAlbedoBaseColour";
import type { IAutoMovieControlRecordDeclared } from "./IAutoMovieControlRecordDeclared";
import type { IAutoMovieControlRecordFlow } from "./IAutoMovieControlRecordFlow";
import type { IAutoMovieControlRecordGraphicsPlate } from "./IAutoMovieControlRecordGraphicsPlate";
import type { IAutoMovieControlRecordLandmark } from "./IAutoMovieControlRecordLandmark";
import type { IAutoMovieControlRecordMaskPositional } from "./IAutoMovieControlRecordMaskPositional";
import type { IAutoMovieControlRecordMaskSemantic } from "./IAutoMovieControlRecordMaskSemantic";
import type { IAutoMovieControlRecordOutlineHull } from "./IAutoMovieControlRecordOutlineHull";
import type { IAutoMovieControlRecordPoseCoco18 } from "./IAutoMovieControlRecordPoseCoco18";
import type { IAutoMovieControlRecordPoseLandmarks } from "./IAutoMovieControlRecordPoseLandmarks";
import type { IAutoMovieControlRecordPoseSegments } from "./IAutoMovieControlRecordPoseSegments";
import type { IAutoMovieControlRecordPoseWholeBody } from "./IAutoMovieControlRecordPoseWholeBody";
import type { IAutoMovieControlRecordTrack } from "./IAutoMovieControlRecordTrack";

/**
 * The record `automovie render --passes` writes as `controls/record.json`
 * beside a film's control frames: which film and attempt drew them, the cameras
 * and tracked points of every frame, each channel's convention, and the SHA-256
 * of every frame file.
 *
 * A generation request names this one file as its conditioning input, and the
 * media manifest records its SHA-256; that digest seals every frame digest
 * listed here, so a request conditioned on hundreds of frames lists one file.
 * The record describes the frames beside it only when the render report beside
 * the film has `status` `published` and its `source.sha256` equals both the
 * film's SHA-256 and this record's `film.sha256`: a blocked or failed attempt
 * installs its own report but keeps the previous film and `controls/`.
 *
 * Every digest is 64 lowercase hexadecimal characters with no prefix, the form
 * the report's `source.sha256` takes. The pair (`pass`, `index`) is unique
 * within one record.
 */
export interface IAutoMovieControlRecord {
  /** The film the channels were drawn from, the render's subject name. */
  film: string;

  /**
   * The source revision of the render attempt, as its report records it: a
   * commit, the commit with `+changes`, or `unrecorded`.
   */
  revision: string;

  /** The drawing backend of the attempt, as its report records it. */
  backend: string;

  /** The frame clock and raster every channel shares with the film. */
  clock: IAutoMovieControlRecord.IClock;

  /**
   * SHA-256 of the `film.mp4` drawn in the same attempt, equal to the report's
   * `source.sha256`.
   */
  filmSha256: string;

  /** One entry per output frame, in index order, at the clock's raster. */
  cameras: IAutoMovieControlRecordCamera[];

  /** One entry per requested track, in request order; empty when none was. */
  tracks: IAutoMovieControlRecordTrack[];

  /**
   * How often the whole-body pose channel drew each bound landmark, in
   * binding order; absent when no binding was given.
   */
  landmarks?: IAutoMovieControlRecordLandmark[];

  /** The forward optical flow, or null when none was requested. */
  flow: IAutoMovieControlRecordFlow | null;

  /** One entry per requested pass, in request order. */
  channels: IAutoMovieControlRecord.IChannel[];
}

/** Companion types of the control record. */
export namespace IAutoMovieControlRecord {
  /** The output frame grid of the film and its channels. */
  export interface IClock {
    /** Exact frames per second as a ratio, the rate the film was encoded at. */
    frameRate: IAutoMovieDeliveryContentAudit.Ratio;

    /** Frames of each channel, the film's frame count. */
    frameCount: number;

    /** Raster width in pixels. */
    width: number;

    /** Raster height in pixels. */
    height: number;
  }

  /** One pass's frames, as written under `controls/`. */
  export interface IChannel {
    /**
     * Id of the pass drawn, a built-in one or one of the subject's own; never
     * `beauty`, which is the film itself.
     */
    pass: string;

    /** What the pass's pixel values mean, as the pass drew them. */
    convention: IConvention;

    /**
     * `coverage` when the frames are RGBA over a transparent background: alpha
     * is 1 where the pass drew something and 0 elsewhere, where the colour is
     * 0 too. Absent for opaque frames and for the graphics plate, whose
     * convention states its alpha.
     */
    alpha?: "coverage";

    /**
     * Paths of the drawn bodies that the pass had no picture of in some frame,
     * such as a horse among the keypoints of people. Absent when there are none.
     */
    undrawn?: string[];

    /**
     * FFmpeg-style input pattern of the frame files, relative to the record's
     * folder, such as `frame_%03d.depth.png`.
     */
    inputPattern: string;

    /** Frames written, equal to the clock's frame count. */
    frameCount: number;

    /**
     * SHA-256 of the frame digests in index order, each written as its 64
     * hexadecimal characters followed by a line feed; one value that changes
     * when any frame does.
     */
    sequenceSha256: string;

    /** Every frame, in index order. */
    frames: IFrame[];
  }

  /** One frame file of a channel. */
  export interface IFrame {
    /**
     * Output frame index from 0, shared with the film's frame at the same
     * index.
     *
     * @minimum 0
     * @multipleOf 1
     */
    index: number;

    /** Output second the frame was drawn at, `index / fps`. */
    seconds: number;

    /** SHA-256 of the PNG file's bytes. */
    sha256: string;
  }

  /**
   * The pixel convention of one channel, tagged by `pass` and `kind`, so a
   * later convention is a new variant beside the one that ships.
   */
  export type IConvention =
    | IAutoMovieControlRecordDepthLinear
    | IAutoMovieControlRecordDepthInverse
    | IAutoMovieControlRecordDepthRelativeInverse
    | IAutoMovieControlRecordMaskSemantic
    | IAutoMovieControlRecordMaskPositional
    | IAutoMovieControlRecordNormalCamera
    | IAutoMovieControlRecordOutlineHull
    | IAutoMovieControlRecordPoseCoco18
    | IAutoMovieControlRecordPoseLandmarks
    | IAutoMovieControlRecordPoseSegments
    | IAutoMovieControlRecordPoseWholeBody
    | IAutoMovieControlRecordAlbedoBaseColour
    | IAutoMovieControlRecordGraphicsPlate
    | IAutoMovieControlRecordDeclared;
}
