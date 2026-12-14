/**
 * Carry an endpoint's surface height, admitted ground threshold and signed
 * depth.
 *
 * One row keeps the deepest capsule endpoint's actual and expected heights
 * together.
 *
 * This is endpoint sampling, not a continuous curved-heightfield solution.
 *
 * All three fields use model/world metres; positive depth means below
 * threshold.
 *
 * A capsule endpoint creates one fixed scalar record.
 *
 * The endpoint reduction keeps the currently deepest row for reporting.
 *
 * Rows live only inside one sampled capsule reduction and no body resource is
 * retained.
 */
export interface IGroundPenetration {
  surfaceY: number;
  minY: number;
  depth: number;
}
