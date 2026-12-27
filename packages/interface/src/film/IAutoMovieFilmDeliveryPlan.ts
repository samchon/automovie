import type { AutoMovieCompilerSide } from "../compiler";
import type { IAutoMovieFilmDeliveryNode } from "./IAutoMovieFilmDeliveryNode";
import type { IAutoMovieFilmDeliveryPointer } from "./IAutoMovieFilmDeliveryPointer";

/** What the writer of a file and the film compiler tell each other of its animation. */
export namespace IAutoMovieFilmDeliveryPlan {
  /** The writer identifies the destination. The compiler supplies the reference curve. */
  export type IBinding =
    | Omit<IAutoMovieFilmDeliveryNode, "times" | "values" | "interpolation">
    | Omit<IAutoMovieFilmDeliveryPointer, "times" | "values" | "interpolation">;

  /** Static destination payloads in destination order, including resource links. */
  export interface IResource {
    readonly type: "node" | "geometry" | "skin" | "morph" | "camera" | "light" | "material" | "texture" | "image";
    readonly path: readonly string[];
    readonly property: string;
    readonly value: string | boolean | readonly number[] | Float32Array | Uint8Array | Uint16Array | Uint32Array;
  }

  export interface ISegment {
    readonly entryId: string;
    /** Production seconds for edits, subject-local seconds for independent exports. */
    readonly output: readonly [start: number, end: number];
    /** Shot-local seconds, null when the segment has no shot. */
    readonly source: readonly [start: number, end: number] | null;
    /** Output second at encoded time zero. */
    readonly origin: number;
    readonly probes: readonly IAutoMovieFilmDeliveryPlan.IProbe[];
  }

  export interface IProbe {
    /** Seconds on the segment output clock, before subtracting its origin. */
    readonly second: number;
    /**
     * Omit for the value at this instant, including a terminal key.
     *
     * A limit is a separate probe. At a step, equal one-sided limits
     * across two sources do not establish which value owns the key.
     */
    readonly side?: AutoMovieCompilerSide;
    /** Qualified source paths in binding order. */
    readonly channels: readonly (readonly string[])[];
  }

  /** Target a supported property of a bound destination. */
  export type IChannel = IAutoMovieFilmDeliveryNode | IAutoMovieFilmDeliveryPointer;

  /** Ordered source binding and encoded knots shared by both target forms. */
  export interface IStream {
    readonly entryId: string;
    readonly path: readonly string[];
    readonly interpolation: "STEP" | "LINEAR" | "CUBICSPLINE";
    /** Encoded seconds relative to segment origin. */
    readonly times: readonly number[];
    /** One tuple per key. Cubic order is incoming derivative, value, outgoing derivative per encoded second. */
    readonly values: readonly (readonly number[])[];
  }
}
