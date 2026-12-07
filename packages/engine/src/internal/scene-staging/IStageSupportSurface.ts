/**
 * One cited surface: when it becomes available, whether it covers a plan point
 * and its ground height there.
 */
export interface IStageSupportSurface {
  start: number;
  contains: (x: number, z: number) => boolean;
  ground: (x: number, z: number) => number;
}
