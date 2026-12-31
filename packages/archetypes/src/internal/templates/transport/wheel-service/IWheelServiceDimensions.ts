/** Sizes of the wheel-service models, in metres. Parts that mate share one. */
export interface IWheelServiceDimensions {
  /** Outer radius of the tyre and height of the hub's axle. */
  readonly radius: number;
  /** Width of the tyre along the axle. */
  readonly width: number;
  /** Cut of the tyre's two outer edges. */
  readonly shoulder: number;
  /** Radius of the rim under the tyre. */
  readonly rimRadius: number;
  /** Depth of the rim along the axle under the tyre. */
  readonly rimDepth: number;
  /** Radius of the flat seat round the wheel's bore. */
  readonly seatRadius: number;
  /** Thickness of the flat seat, which the fastener clamps to the flange. */
  readonly seatThickness: number;
  /** Length of the tyre's shoulder that each hand may take. */
  readonly wheelGripLength: number;
  /** Radius of the wheel's bore. */
  readonly boreRadius: number;
  /** Radius of the hub's pilot in the bore. */
  readonly pilotRadius: number;
  /** Length of the pilot out of the flange. */
  readonly pilotLength: number;
  /** Radius of the hub's flange. */
  readonly flangeRadius: number;
  /** Thickness of the flange, from the carrier to the wheel. */
  readonly flangeThickness: number;
  /** Length of the carrier along the axle. */
  readonly carrierLength: number;
  /** Drop of the carrier's underside below the axle. */
  readonly carrierDrop: number;
  /** Size of the carrier across the axle. */
  readonly carrierDepth: number;
  /** Radius of the fastener's stem. */
  readonly stemRadius: number;
  /** Radius of the fastener's clamping face. */
  readonly clampRadius: number;
  /** Thickness of the clamping flange, from the seat to the hex. */
  readonly clampThickness: number;
  /** Radius of the fastener's hex over its corners. */
  readonly fastenerRadius: number;
  /** Length of the hex along the axle. */
  readonly fastenerHead: number;
  /** Space between the hex and the socket. */
  readonly socketClearance: number;
  /** Radius of the socket over its corners. */
  readonly socketOuterRadius: number;
  /** Thickness of the socket's bottom. */
  readonly socketBack: number;
  /** Radius of the wrench's extension. */
  readonly extensionRadius: number;
  /** Radius of the wrench's bar. */
  readonly barRadius: number;
  /** Length of the bar from the extension's axis. */
  readonly barLength: number;
  /** The tyre's outward face to the axis of the wrench's bar, both mated. */
  readonly barStandoff: number;
  /** The extension's axis to the middle of the hand on the bar. */
  readonly gripPlace: number;
  /** Length of the bar the hand may take. */
  readonly gripLength: number;
  /** Rise of the jack's saddle in one turn: the pinion's pitch circumference. */
  readonly jackRise: number;
  /** Rise of the jack's saddle from its lowest place to its highest. */
  readonly jackLift: number;
  /** Width of the jack's base along the crank's sweep. */
  readonly baseWidth: number;
  /** Thickness of the jack's base. */
  readonly baseThickness: number;
  /** Depth of the jack's base along the crank's shaft. */
  readonly baseDepth: number;
  /** Height of the square guide above the base. */
  readonly guideHeight: number;
  /** Clear width of the guide. */
  readonly guideOpening: number;
  /** Wall of the guide. */
  readonly guideWall: number;
  /** Side of the square rack. */
  readonly rackWidth: number;
  /** Height of the lowered rack's foot above the floor. */
  readonly rackFoot: number;
  /** Side of the square saddle. */
  readonly saddleWidth: number;
  /** Thickness of the saddle. */
  readonly saddleThickness: number;
  /** Height of the crank's shaft above the floor. */
  readonly shaftHeight: number;
  /** Radius of the crank's shaft. */
  readonly shaftRadius: number;
  /** Length of the shaft out of the guide. */
  readonly shaftLength: number;
  /** The shaft to the crank's grip. */
  readonly crankReach: number;
  /** Radius of the crank's arm. */
  readonly crankArmRadius: number;
  /** Radius of the crank's grip. */
  readonly crankGripRadius: number;
  /** Length of the crank's grip. */
  readonly crankGripLength: number;
}
