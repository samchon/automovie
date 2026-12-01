/*
 * What this process's prepared values have done since the last reset: a
 * bounded set of counts a measurement reads around one construction.
 */
export interface IMotionPreparedCounters {
  /* Builds started, provisional or prepared. */
  builds: number;

  /* Values a preparation committed. */
  prepared: number;

  /* Provisional builds outside any stable evaluation. */
  cold: number;

  /* Provisional reads a stable evaluation answered with a completed value. */
  hits: number;

  /* Provisional builds of a value an invalidation released earlier in the same evaluation. */
  repeats: number;

  /* Builds that threw. */
  failures: number;

  /* Reads refused because their value was being built. */
  reentries: number;

  /* The deepest nesting of builds inside builds. */
  depth: number;
}
