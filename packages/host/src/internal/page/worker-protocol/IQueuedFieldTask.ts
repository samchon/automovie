/** Region descriptor with a half-open slice of the shared vertex list. */
export interface IQueuedFieldTask {
  readonly index: number;
  readonly region: number;
  readonly vertexStart: number;
  readonly vertexEnd: number;
  readonly segment: readonly number[] | null;
  readonly joined: readonly [boolean, boolean];
  readonly samples: number;
}
