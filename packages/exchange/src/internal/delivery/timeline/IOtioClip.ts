import type { IOtioRange } from "./IOtioRange";

/** One cut entry laid on the output frame grid, before it is written. */
export interface IOtioClip {
  /** Index in the cut. */
  entry: number;

  /** `{entry}:{shot}`, unique in the cut. */
  name: string;

  /** Output frame the clip starts at. */
  first: number;

  /** Output frame the next clip starts at. */
  end: number;

  /** The clip's range on its media's clock. */
  range: IOtioRange;

  /** Media seconds per output second the recipient applies. */
  scalar: number;

  /** The file, or null when the shot has none. */
  path: string | null;

  /** Frames the file holds, or null without a file. */
  available: IOtioRange | null;

  /** Blend into this clip from the previous one. */
  transition: IOtioClip.ITransition | null;
}
export namespace IOtioClip {
  /** A blend that starts at the clip's first frame. */
  export interface ITransition {
    /** The authored kind. */
    kind: "crossDissolve" | "fade";

    /** Output frames it lasts, read from the previous clip's tail. */
    frames: number;
  }
}
