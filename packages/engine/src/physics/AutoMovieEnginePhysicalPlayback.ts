import type {
  IAutoMovieContactReceipt,
  IAutoMovieDecodePhysicalPlayback,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSupportWrench,
  IAutoMoviePhysicsCache,
} from "@automovie/interface";

import {
  admitPhysicalPlaybackMetadata,
} from "./internal/admitPhysicalPlaybackMetadata";
import { encodePhysicalPlayback } from "./internal/encodePhysicalPlayback";
import {
  physicalPlaybackInterpolation,
} from "./internal/physicalPlaybackInterpolation";
import { decodePhysicalPlayback } from "./internal/playback/decodePhysicalPlayback";
import { samplePhysicalOwnership } from "./internal/samplePhysicalOwnership";

/**
 * Compact precomputed playback, loaded without initializing the native solver.
 * One little-endian Float64 record stores each segment's pose and velocities,
 * and a run of frames repeating one record, as a settled body's, stores it once
 * (`IAutoMoviePhysicalPlayback.IHeader.held`). A SHA-256 trailer detects
 * damaged data; the caller's expected input identity independently rejects
 * stale performances. Loading checks the byte budget before copying, then
 * admits frame/segment counts before scanning records. WebCrypto is required,
 * as provided by Node 22 and secure browser contexts (localhost).
 */
export class AutoMovieEnginePhysicalPlayback {
  /**
   * Refuse inconsistent causal metadata even when an archive has a valid
   * integrity trailer: budgets, references, clocks, orderings, unit normals and
   * allocation residuals. Contact episodes must fit the archive's film duration
   * and name known segments or the floor. Invalid metadata throws.
   */
  public static admitMetadata(
    header: IAutoMoviePhysicalPlayback.IHeader,
  ): void {
    admitPhysicalPlaybackMetadata(header);
  }

  /*
   * Bytes per position/quaternion/linear/angular-velocity record.
   */
  private static readonly stride: number = 13 * 8;

  /*
   * Each segment's first record index, in segment-major order.
   */
  private readonly bases: number[];

  /*
   * Each segment's held runs, in frame order.
   */
  private readonly runs: IAutoMoviePhysicalPlayback.IHeld[][];

  /*
   * Only an admitted owned archive can construct a playback reader.
   */
  private constructor(
    /*
     * Owned bytes, retained for this reader's lifetime.
     */ private readonly bytes: Uint8Array<ArrayBuffer>,
    /*
     * Admitted immutable metadata.
     */ private readonly header: IAutoMoviePhysicalPlayback.IHeader,
    /*
     * Aligned first Float64 record byte.
     */ private readonly offset: number,
  ) {
    const frames: number = Math.round(header.duration * header.rate) + 1;
    this.runs = header.segments.map(
      (): IAutoMoviePhysicalPlayback.IHeld[] => [],
    );
    for (const run of header.held) this.runs[run.segment]!.push(run);
    this.bases = [];
    let base: number = 0;
    for (const runs of this.runs) {
      this.bases.push(base);
      base += runs.reduce(
        (stored: number, run: IAutoMoviePhysicalPlayback.IHeld): number =>
          stored - (run.to - run.from),
        frames,
      );
    }
  }

  /** Exact sampled-input identity retained by the producer. */
  public get identity(): string {
    return this.header.identity;
  }
  /** Completed film seconds. */
  public get duration(): number {
    return this.header.duration;
  }
  /** Cached intervals per second. */
  public get rate(): number {
    return this.header.rate;
  }
  /** Causal measured contact episodes from the same computed performance. */
  public get contacts(): readonly IAutoMovieContactReceipt[] {
    return this.header.contacts;
  }
  /** Actual recovery requests and landings, including failures. */
  public get recovery(): Readonly<
    Record<string, IAutoMoviePhysicalRecoveryState>
  > {
    return this.header.recovery;
  }
  /** Exact native ownership transitions, including substep event times. */
  public get ownership(): readonly IAutoMoviePhysicalOwnershipEvent[] {
    return this.header.ownership;
  }
  /**
   * Requested versus allocated support predictions, before native motor
   * caps/integration. Actual floor load is measured only by contacts.
   */
  public get supportWrenches(): readonly IAutoMoviePhysicalSupportWrench[] {
    return this.header.supportWrenches;
  }
  /** The authored impulses the producer applied, velocity breaks for `at`. */
  public get impulses(): readonly IAutoMoviePhysicalImpulseEvent[] {
    return this.header.impulses;
  }
  /**
   * Read the segment's last recorded authority change at local film seconds.
   *
   * Rejects out-of-film time and a body/bone without a preceding ownership
   * event. Substep transitions retain their actual event times.
   */
  public ownershipAt(
    body: string,
    bone: string,
    seconds: number,
  ): IAutoMoviePhysicalOwnershipEvent["kind"] {
    return samplePhysicalOwnership(
      this.header.ownership,
      this.duration,
      body,
      bone,
      seconds,
    );
  }

  /**
   * Pack completed cached poses and causal metadata into an owned archive.
   *
   * MaximumBytes caps the final archive, not the metadata serialization's
   * transient memory. Native/controller checkpoints remain in the live cache.
   * The encoder rejects incomplete frames; WebCrypto supplies the integrity
   * digest.
   */
  public static async encode(
    cache: IAutoMoviePhysicsCache,
    maximumBytes: number,
  ): Promise<Uint8Array<ArrayBuffer>> {
    return encodePhysicalPlayback(cache, maximumBytes);
  }

  /**
   * Load an archive against the expected identity of the current sampled input.
   *
   * The decoder copies source bytes before its asynchronous integrity check.
   * Positive safe-integer byte/frame/segment budgets bound admission. Invalid
   * format, identity, record data or causal metadata reject the promise; no
   * solver is initialized and no partially admitted reader is returned.
   */
  public static async decode(
    source: Uint8Array,
    expectedIdentity: string,
    budget: AutoMovieEnginePhysicalPlayback.IDecodeBudget,
  ): Promise<IAutoMoviePhysicalPlayback> {
    const decoded: Awaited<IAutoMovieDecodePhysicalPlayback.IResult> =
      await AutoMovieEnginePhysicalPlayback.decodeResult(
        source,
        expectedIdentity,
        budget,
      );
    return new AutoMovieEnginePhysicalPlayback(
      decoded.bytes,
      decoded.header,
      decoded.offset,
    );
  }

  /** Decode admitted archive metadata without constructing a playback reader. */
  public static decodeResult(
    source: Uint8Array,
    expectedIdentity: string,
    budget: IAutoMovieDecodePhysicalPlayback.IBudget,
  ): Promise<IAutoMovieDecodePhysicalPlayback.IResult> {
    return decodePhysicalPlayback(source, expectedIdentity, budget);
  }

  /**
   * Sample stored world-space poses and velocities at local film seconds.
   *
   * Rejects time outside [0,duration]. Reads what the producer's cache reads
   * there, bit for bit: a stored instant or a held run exactly, and between
   * records each segment's velocity-consistent cubic, or its chord over a
   * contact episode or after an impulse (`IAutoMoviePhysicsCache.at`). Returns
   * a fresh frame without advancing a solver.
   */
  public at(seconds: number): IAutoMoviePhysicalFrame {
    if (seconds < 0 || seconds > this.duration)
      throw new Error("Physical playback seek outside completed film");
    const step: number = seconds * this.rate;
    const low: number = Math.floor(step);
    const high: number = Math.ceil(step);
    const fraction: number = step - low;
    const view: DataView = new DataView(this.bytes.buffer);
    const read = (
      frame: number,
      index: number,
    ): IAutoMoviePhysicalSegmentState => {
      const offset: number =
        this.offset +
        (this.bases[index]! + this.stored(index, frame)) *
          AutoMovieEnginePhysicalPlayback.stride;
      function number(field: number): number {
        return view.getFloat64(offset + field * 8, true);
      }
      return {
        position: { x: number(0), y: number(1), z: number(2) },
        rotation: { x: number(3), y: number(4), z: number(5), w: number(6) },
        velocity: { x: number(7), y: number(8), z: number(9) },
        angularVelocity: { x: number(10), y: number(11), z: number(12) },
      };
    };
    const breaks: physicalPlaybackInterpolation.IBreaks = physicalPlaybackInterpolation.breaks(
      this.header.contacts,
      this.header.impulses,
      this.rate,
      low,
    );
    const bodies: IAutoMoviePhysicalFrame["bodies"] = {};
    for (const [index, [body, bone]] of this.header.segments.entries()) {
      if (bodies[body] === undefined) bodies[body] = {};
      bodies[body][bone] = physicalPlaybackInterpolation.segment(
        read(low, index),
        read(high, index),
        1 / this.rate,
        fraction,
        physicalPlaybackInterpolation.broken(breaks, body, bone),
      );
    }
    return { seconds, bodies };
  }

  /*
   * A frame's record index within its segment's stored records: a held frame
   * reads its run's first record, and every earlier run's omitted frames
   * shift the later ones.
   */
  private stored(segment: number, frame: number): number {
    let index: number = frame;
    for (const run of this.runs[segment]!) {
      if (frame <= run.from) break;
      index -= Math.min(frame, run.to) - run.from;
    }
    return index;
  }
}

/** Named shapes of `AutoMovieEnginePhysicalPlayback`. */
export namespace AutoMovieEnginePhysicalPlayback {
  /** The `budget` argument of `AutoMovieEnginePhysicalPlayback.decode`. */
  export interface IDecodeBudget {
    /** The most archive bytes admitted; a positive safe integer. */
    maximumBytes: number;

    /**
     * The most cached frames admitted, counting both ends of the duration; a
     * positive safe integer.
     */
    maximumFrames: number;

    /** The most cached segments admitted; a positive safe integer. */
    maximumSegments: number;
  }
}
