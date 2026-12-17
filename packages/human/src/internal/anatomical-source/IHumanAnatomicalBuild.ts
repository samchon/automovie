import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanAnatomicalMouthPoint } from "./IHumanAnatomicalMouthPoint";
import type { IHumanAnatomicalPoint } from "./IHumanAnatomicalPoint";
import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";

/**
 * One trim publication. A producer registers exact occurrences on the mesh
 * and independent mouth parts. Absent bindings remain unknown.
 */
export interface IHumanAnatomicalBuild {
  readonly generation: symbol;
  readonly sources: readonly IHumanAnatomicalSource[];
  readonly mesh: IAutoMovieConstructionRealization.IMesh;
  /** Raw row to occurrence. Several occurrences can share one owner name. */
  readonly points: ReadonlyMap<number, IHumanAnatomicalPoint>;
  /** A single oral part may emit several independently registered landmarks. */
  readonly mouth: ReadonlyMap<IHumanAnatomicalSource, IHumanAnatomicalMouthPoint>;
}
