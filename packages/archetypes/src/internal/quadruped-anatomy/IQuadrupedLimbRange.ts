/**
 * A four-bar quadruped limb solved from its neutral controls. The upper bar and
 * its folded lower carriage form one exact triangle; an oriented terminal goal
 * fixes the fourth bar and solves the proximal three.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
/**
 * Root-to-target distance admitted by one folded carriage, metres: the
 * terminal for point-only solves, or target(endpoint) for oriented solves.
 */
export interface IQuadrupedLimbRange {
  /** Inner triangle tangency, metres; zero itself cannot orient the solve. */
  minimum: number;
  /** Outer triangle tangency, metres. */
  maximum: number;
}
