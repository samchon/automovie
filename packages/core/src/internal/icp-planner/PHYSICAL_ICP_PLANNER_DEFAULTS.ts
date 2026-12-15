import type { AutoMovieCorePhysicalIcpPlanner } from "../../physics/solver/AutoMovieCorePhysicalIcpPlanner";

export const PHYSICAL_ICP_PLANNER_DEFAULTS: Readonly<AutoMovieCorePhysicalIcpPlanner.IParameters> = {
  entryOffset: { x: 0.0, y: -0.005 },
  exitOffset: { x: 0.0, y: 0.025 },
  entryBounds: { min: 0.0, max: 0.03 },
  exitBounds: { min: -0.04, max: 0.08 },
  swing: 0.6,
  transfer: 0.25,
  finalTransfer: 0.25,
  transferSplit: 0.5,
  swingSplit: 0.5,
  maximumSplineDuration: 0.5,
  stepLengthFactor: 1.0 / 3.0,
  minimumTimeOnExit: 0.0,
  velocityDecay: undefined,
  safeDistance: 0.01,
  chicken: 0.5,
  holdShrink: 0.08,
  maxErrorToStanding: 0.025,
};
