import type { AutoMovieCorePhysicalIcpController } from "../../physics/solver/AutoMovieCorePhysicalIcpController";

export const PHYSICAL_ICP_CONTROLLER_ZULU: Readonly<AutoMovieCorePhysicalIcpController.IParameters> = {
  forwardWeight: 0.5,
  lateralWeight: 0.5,
  rateWeight: 1e-8,
  copCmpRateWeight: 0.0,
  kpParallel: 2.5,
  kpOrthogonal: 2.0,
  ki: 2.0,
  dynamicsWeight: 10000.0,
  cmpWeight: 10.0,
  scaleWeightWithGain: true,
  directionWeight: 1e6,
  safeCopDistance: 0.002,
  deadband: 0.0,
  smartIntegrator: true,
  stuckThreshold: 0.06,
  maxFeedbackParallel: Number.POSITIVE_INFINITY,
  maxFeedbackOrthogonal: Number.POSITIVE_INFINITY,
  maxFeedbackRate: Number.POSITIVE_INFINITY,
  integralLeak: 1.0,
  maxIntegral: Number.POSITIVE_INFINITY,
};
