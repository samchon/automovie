/** Prepared bytes keyed by the complete compiled motion job and its runtime. */
export interface IMotionArchive {
  readonly key: string;
  readonly cache: "hit" | "miss";
  readonly bytes: Buffer;
}
