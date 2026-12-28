/** Prepared shortest-arc cubic-corrected NLERP parameters for one rotation pair. */
export interface ICachedSlerp {
  readonly lrx: number;
  readonly lry: number;
  readonly lrz: number;
  readonly lrw: number;
  readonly rrx: number;
  readonly rry: number;
  readonly rrz: number;
  readonly rrw: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly k: number;
}
