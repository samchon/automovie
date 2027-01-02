/** Source key runs that share a single binary32 second on the file clock. */
export interface IDelayedClock {
  readonly lead: number;
  readonly drift: Readonly<Record<"seconds" | "at", number>>;
  readonly originalCount: number;
  readonly times: Float32Array;
  readonly runs: readonly (readonly [first: number, last: number])[];
  readonly dropped: number;
  readonly firstDroppedAt: number;
  readonly firstMergedTo: number;
}
