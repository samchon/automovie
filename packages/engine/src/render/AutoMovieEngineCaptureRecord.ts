import { readCaptureObservation } from "../internal/capture-inspection/readCaptureObservation";
import { readCapturePicks } from "../internal/capture-inspection/readCapturePicks";
import { isCaptureFileName } from "../internal/capture-journal/isCaptureFileName";
import { readOwnedCaptureFiles } from "../internal/capture-journal/readOwnedCaptureFiles";
import { readCaptureComparison } from "../internal/capture-stills/readCaptureComparison";
import { readCaptureWorldRoot } from "../internal/capture-stills/readCaptureWorldRoot";
import { readRetainedCaptureFrames } from "../internal/capture-stills/readRetainedCaptureFrames";
import type { IAutoMovieCaptureRecord, IAutoMovieDeliveryContentAudit, IAutoMovieInspectionPick, IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

/** Admit stored capture journals and expose the evidence their readers can use. */
export namespace AutoMovieEngineCaptureRecord {
  /** Check whether a stored name addresses one file in the capture folder. */
  export function isFileName(value: unknown): value is string {
    return isCaptureFileName(value);
  }

  /** Read locally owned filenames from a running or complete capture journal. */
  export function ownedFiles(value: unknown): readonly string[] | null {
    return readOwnedCaptureFiles(value);
  }

  /** Read a stored pick list in original request order. */
  export function picks(value: unknown): IAutoMovieInspectionPick[] | null {
    return readCapturePicks(value);
  }

  /** Read comparable stored capture rows, including admitted motion trails. */
  export function comparison(
    value: unknown,
  ): IAutoMovieCaptureRecord.IComparison | null {
    return readCaptureComparison(value);
  }

  /** Read the retained still addresses and source clock of a complete capture journal. */
  export function retainedFrames(value: unknown): IRetainedFrames | null {
    return readRetainedCaptureFrames(value);
  }

  /** The stills of a complete capture and the source that produced them. */
  export interface IRetainedFrames {
    /** Recorded subject name. */
    readonly subject: string;

    /** Every drawn cell, in record order. */
    readonly stills: readonly IRetainedStill[];

    /** A drawn subject or a decoded video with its clock. */
    readonly source: IRetainedSource;
  }

  /** One drawn cell's address, camera and stored file. */
  export interface IRetainedStill
    extends IAutoMovieCaptureRecord.IObservedCellAddress {
    /** Recorded camera JSON, or null when absent. */
    readonly camera: string | null;

    /** Plain stored still name, or null when the row names none. */
    readonly file: string | null;

    /** SHA-256 of the stored still's bytes, when recorded. */
    readonly fileSha256?: string;
  }

  /** Where the retained stills came from. */
  export type IRetainedSource = IDrawnSource | IVideoSource;

  /** Stills drawn from a subject. */
  export interface IDrawnSource {
    /** Selects a drawn subject. */
    readonly type: "drawn";
  }

  /** Stills decoded from a video file. */
  export interface IVideoSource {
    /** Selects a decoded video. */
    readonly type: "video";

    /** The decoder's presentation clock, or why it is unusable. */
    readonly clock: IRetainedVideoClock;
  }

  /** An exact decoder clock or the reason none is available. */
  export type IRetainedVideoClock = IExactClock | IUnusableClock;

  /** Presentation timestamps bound to one file and stream. */
  export interface IExactClock {
    /** The extraction recorded every selected frame's ticks. */
    readonly success: true;

    /** SHA-256 of the decoded file. */
    readonly fileSha256: string;

    /** Absolute decoded stream index. */
    readonly streamIndex: number;

    /** Timestamp of each native frame index. */
    readonly times: ReadonlyMap<
      number,
      IAutoMovieDeliveryContentAudit.ITimestamp
    >;
  }

  /** A decoded record whose clock cannot address its frames. */
  export interface IUnusableClock {
    /** No exact clock is available. */
    readonly success: false;

    /** The clock is absent, or names an invalid or repeated frame. */
    readonly reason: "missing" | "invalid-frame";
  }

  /** Read the stored root comparison from a complete capture round. */
  export function worldRoot(
    value: unknown,
  ): IAutoMovieRetainedWorldRootComparison.IAdmittedRecord | null {
    return readCaptureWorldRoot(value);
  }

  /** Read diagnostic evidence and its retained still identities from a complete round. */
  export function observe(
    value: unknown,
  ): IAutoMovieCaptureRecord.IObservation {
    return readCaptureObservation(value);
  }
}
