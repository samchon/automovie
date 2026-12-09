/**
 * Injectable distal digit skin-sampling grid parameters for evaluating the
 * nail-unit construction on a continuous lofted digit family.
 *
 * Mathematical basis (`Derived` chord-error bound):
 * - On a distal digit turning on minimum transverse curvature radius `R ~ 5 mm`,
 *   bilinear interpolation over axial step `h` incurs at most `h^2 / (8 R)`
 *   chord error (`~ 0.0016 mm` at `h = 0.25 mm`).
 */
export interface IHumanNailSkinSamplingParams {
  /** Axial sampling step along the distal segment skin net, mm (`> 0`). */
  readonly stationStepMm: number;
  /** Uniform circumferential phase samples round the digit (`integer >= 36`). */
  readonly phaseSamples: number;
  /** Axial margin sampled proximally before the distal interphalangeal joint, mm (`>= 0`). */
  readonly beforeJointMm: number;
}
