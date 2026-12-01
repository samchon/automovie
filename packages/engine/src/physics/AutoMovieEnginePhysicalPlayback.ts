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
import { prepareSamplePhysicalOwnership } from "./internal/samplePhysicalOwnership";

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
   * Each segment's stored records, in the header's order.
   */
  private readonly segments: ISegmentRecords[];

  /*
   * Whether a segment reads a cached interval as a chord.
   */
  private readonly breaks: ReturnType<
    typeof physicalPlaybackInterpolation.prepareBreaks
  >;

  /*
   * A segment's state between two stored records.
   */
  private readonly between: ReturnType<
    typeof physicalPlaybackInterpolation.prepareSegment
  >;

  /*
   * A segment's recorded authority.
   */
  private readonly owned: ReturnType<typeof prepareSamplePhysicalOwnership>;

  /*
   * Only an admitted owned archive can construct a playback reader.
   */
  private constructor(
    /*
     * Owned bytes, retained for this reader's lifetime.
     */ bytes: Uint8Array<ArrayBuffer>,
    /*
     * Admitted immutable metadata.
     */ private readonly header: IAutoMoviePhysicalPlayback.IHeader,
    /*
     * Aligned first Float64 record byte.
     */ offset: number,
  ) {
    const { stride } = AutoMovieEnginePhysicalPlayback;
    const frames: number = Math.round(header.duration * header.rate) + 1;
    const runs: IAutoMoviePhysicalPlayback.IHeld[][] = header.segments.map(
      (): IAutoMoviePhysicalPlayback.IHeld[] => [],
    );
    for (const run of header.held) runs[run.segment]!.push(run);
    const view: DataView = new DataView(bytes.buffer);
    this.segments = [];
    let base: number = 0;
    for (const [index, held] of runs.entries()) {
      const [body, bone] = header.segments[index]!;
      this.segments.push({
        body,
        bone,
        read: prepareRecord(view, offset + base * stride, stride, held),
      });
      base += held.reduce(
        (stored: number, run: IAutoMoviePhysicalPlayback.IHeld): number =>
          stored - (run.to - run.from),
        frames,
      );
    }
    this.breaks = physicalPlaybackInterpolation.prepareBreaks(
      header.contacts,
      header.impulses,
      header.rate,
    );
    this.between = physicalPlaybackInterpolation.prepareSegment(
      1 / header.rate,
    );
    this.owned = prepareSamplePhysicalOwnership(
      header.ownership,
      header.duration,
    );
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
    t: number,
  ): IAutoMoviePhysicalOwnershipEvent["kind"] {
    return this.owned(body, bone)(t);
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
  public at(t: number): IAutoMoviePhysicalFrame {
    if (t < 0 || t > this.duration)
      throw new Error("Physical playback seek outside completed film");
    const step: number = t * this.rate;
    const low: number = Math.floor(step);
    const high: number = Math.ceil(step);
    const u: number = step - low;
    const broken: (body: string, bone: string) => boolean = this.breaks(low);
    const bodies: IAutoMoviePhysicalFrame["bodies"] = {};
    for (const { body, bone, read } of this.segments) {
      if (bodies[body] === undefined) bodies[body] = {};
      bodies[body][bone] = this.between(
        read(low),
        read(high),
        u,
        broken(body, bone),
      );
    }
    return { seconds: t, bodies };
  }
}

/*
 * A segment's identity and the reader of its stored state at a frame.
 */
interface ISegmentRecords {
  body: string;
  bone: string;
  read: (frame: number) => IAutoMoviePhysicalSegmentState;
}

/*
 * Prepare a segment's stored records.
 * Parameter view: The archive's bytes.
 * Parameter first: The segment's first record byte.
 * Parameter stride: Bytes per record.
 * Parameter runs: The segment's held runs, in frame order.
 * Returns: The reader of the segment's state at a frame.
 */
function prepareRecord(
  view: DataView,
  first: number,
  stride: number,
  runs: readonly IAutoMoviePhysicalPlayback.IHeld[],
): (frame: number) => IAutoMoviePhysicalSegmentState {
  const stored: (frame: number) => number = prepareStored(runs);
  return (frame: number): IAutoMoviePhysicalSegmentState => {
    const offset: number = first + stored(frame) * stride;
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
}

/*
 * Prepare a frame's record index within its segment's stored records: a held
 * frame reads its run's first record, and every earlier run's omitted frames
 * shift the later ones.
 * Parameter runs: The segment's held runs, in frame order.
 * Returns: The reader of a frame's record index.
 */
function prepareStored(
  runs: readonly IAutoMoviePhysicalPlayback.IHeld[],
): (frame: number) => number {
  return (frame: number): number => {
    let index: number = frame;
    for (const run of runs) {
      if (frame <= run.from) break;
      index -= Math.min(frame, run.to) - run.from;
    }
    return index;
  };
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
