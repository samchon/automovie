import type { IAutoMovieQuantity } from "@automovie/interface";

/** A span for which a measure has no range. */
export interface IMeasureOpen {
  /** The variant. */
  readonly type: "open";

  /** What is missing: a field of a rig, a body that is absent, a service, or a direction. */
  readonly missing: string;

  /** Whether a shorter span could have one. What is missing is missing in every part else. */
  readonly halve: boolean;

  /** The inputs exist but an intervening change has no representable motion time. */
  readonly unresolved?: true;

  /** How much of what is missing was needed there, at least 0. Absent where nothing tells it. */
  readonly needed?: IAutoMovieQuantity;
}
