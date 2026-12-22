/** Matching physical dimensions of the wheel-service models, in metres. */
export interface IWheelServiceDimensions {
  readonly radius: number;
  readonly width: number;
  readonly shoulder: number;
  readonly rimRadius: number;
  readonly boreRadius: number;
  readonly pilotRadius: number;
  readonly pilotLength: number;
  readonly carrierBack: number;
  readonly carrierFront: number;
  readonly carrierDrop: number;
  readonly fastenerRadius: number;
  readonly fastenerStem: number;
  readonly fastenerHead: number;
  readonly socketClearance: number;
  readonly socketOuterRadius: number;
  /** The tyre's outward face to the axis of the wrench's bar, both mated. */
  readonly barStandoff: number;
  readonly jackRise: number;
}
