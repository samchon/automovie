/**
 * Spatial clearance sample expressed in shoulder-centered thorax axes:
 * `depthMm > 0` below the glenohumeral joint, `forwardMm` along thorax +X,
 * and `reachMm` measuring lateral outward extent (for body points) or medial
 * inward extent (for arm points).
 */
export interface IHumanClearanceSample {
  /** Inferior distance below the glenohumeral origin, mm. */
  readonly depthMm: number;
  /** Anteroposterior coordinate relative to the glenohumeral origin, mm. */
  readonly forwardMm: number;
  /** Signed lateral reach (body +Z outward, or arm -Z medial), mm. */
  readonly reachMm: number;
}
