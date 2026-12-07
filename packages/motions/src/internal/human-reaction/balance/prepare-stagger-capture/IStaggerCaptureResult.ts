import type {
  IStaggerRecoveryState,
} from "../stagger-recover/IStaggerRecoveryState";

/**
 * The record of `IStaggerCaptureResult`'s site.
 */
export type IStaggerCaptureResult = {
  distance: (steps: number) => number;
  offset: (state: IStaggerRecoveryState) => number;
  fewest: (state: IStaggerRecoveryState) => number;
};
