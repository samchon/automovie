import type { IAutoMovieGaitTable } from "@automovie/interface";

/*
 * Reading a species gait table at one body: its speeds and stride times scaled
 * to the body's height, each gait's stride-length rows for the stride clock,
 * its duty factors at a speed, its footfall row for a lead, which of its feet
 * land together, and the gait a speed calls for.
 *
 * A table states stride time by speed, the measure gait studies report; the
 * stride clock reads stride length, `L = v T`, at the same rows, interpolated
 * linearly in speed between them (`AutoMovieEngineMotionCycle.fromDistance`).
 */
/** A table read at one body. */
export interface ILeggedTableReading<
  Gait extends string,
  Effector extends string,
> {
  table: IAutoMovieGaitTable<Gait, Effector, string>;
  pairs: readonly string[];
  quadruped: boolean;
  /** The speed and time scale, `sqrt(withers / reference)`, or 1 for an absolute table. */
  scale: number;
  tempo: number;
  hip: number;
  mass: number | undefined;
}
