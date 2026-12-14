import type { ISoftBodyTethered } from "./ISoftBodyTethered";

/** The mutable integration state before a step. The sweep's scratch resets. */
export interface ISoftBodyCheckpoint {
  position: Float64Array<ArrayBuffer>;
  velocity: Float64Array<ArrayBuffer>;
  carried: Float64Array<ArrayBuffer>;
  inverseMass: Float64Array<ArrayBuffer>;
  free: Uint8Array<ArrayBuffer>;
  external: number[];
  contacts: number;
  tethered: ISoftBodyTethered | null;
}
