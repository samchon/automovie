import type { IOtioRange } from "./IOtioRange";

/** One cut entry laid on the output frame grid, before it is written. */
export interface IOtioClip {
  /** Clip with media or gap with filler. */
  kind: "clip" | "gap";

  /** Index in the cut. */
  entry: number;

  /** `{entry}:{shot}` or `{entry}:{entryId}`, unique in the cut. */
  name: string;

  /** Output frame the clip starts at. */
  first: number;

  /** Output frame the next clip starts at. */
  end: number;

  /** The clip's range on its media's clock, or the gap's output range. */
  range: IOtioRange;

  /** Media seconds per output second the recipient applies. */
  scalar: number;

  /** The file, or null when the shot has none or the entry is a gap. */
  path: string | null;

  /** Frames the file holds, or null without a file or when its length is unknown. */
  available: IOtioRange | null;

  /** Blend into this clip from the previous one. */
  transition: IOtioClip.ITransition | null;
}
export namespace IOtioClip {
  /** A blend around the cut before its clip. */
  export interface ITransition {
    /** The authored kind. */
    kind: "crossDissolve" | "fade";

    /** Output frames the incoming clip extends before the cut. */
    inFrames: number;

    /** Output frames the outgoing clip extends after the cut. */
    outFrames: number;
  }
}
