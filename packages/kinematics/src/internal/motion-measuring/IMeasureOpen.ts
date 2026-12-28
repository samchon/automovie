import type { IAutoMovieQuantity } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";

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

  /** Typed findings from the underlying query when more than one or warning-bearing cause applies. */
  readonly findings?: readonly StagedFinding[];

  /** Best available distance witness from valid pairs when an overall minimum stayed incomplete. */
  readonly witness?: {
    readonly distance: number;
    readonly pair: number;
    readonly exact: boolean;
  };
}
