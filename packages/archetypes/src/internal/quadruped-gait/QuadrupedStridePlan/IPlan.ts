import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IPreparedStride } from "./IPreparedStride";

/** A built plan and its readers. */
export interface IPlan {
  /** The phase reached at the trajectory end. */
  total: number;

  /** The stride of an index, held at the ends for virtual neighbours. */
  strideOf: (index: number) => IPreparedStride;

  /** The phase at a film second. */
  phaseAt: (t: number) => number;

  /** The film second a phase is reached. */
  secondsAt: (phase: number) => number;

  /** The absolute landing phase of a hoof's landing of an index. */
  landing: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    index: number,
  ) => number;

  /** The index of a hoof's latest landing at or before a phase. */
  latest: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    phase: number,
  ) => number;
}
