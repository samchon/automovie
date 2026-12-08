/**
 * One slab section in the span frame, ordered along local Z and measured in
 * metres.
 */
export interface IPassageLeg {
  readonly from: number;
  readonly to: number;
  readonly fromHeight: number;
  readonly toHeight: number;
}
