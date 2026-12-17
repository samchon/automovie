/** Reference stations in millimetres for joining the supplied conic families. */
export interface IHumanConstructionTopology {
  /** Last arm station at the continuation to the hand. */
  readonly armEndMm: number;
  /** Distal limit of the thigh separation on the leg path. */
  readonly kneeStationMm: number;
  /** Nasal band offsets from the first section in periodic phase order. */
  readonly noseRailsMm: readonly number[];
}
