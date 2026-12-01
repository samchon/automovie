/*
 * The inputs of capture stepping beyond the props: the defaults it read.
 */
export interface IHumanSteppingCaptureInputs {
  /* A normal step's length, metres (`step.length`). */
  step: number;
  /* The swinging sole's clearance, metres (`step.clearance`). */
  clearance: number;
  /* The period of one step, seconds (`step.period`). */
  period: number;
  /* The margin the extrapolated centre keeps inside the support (`balance.margin`). */
  margin: number;
}
