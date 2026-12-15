/**
 * Exact meridian radius upper bounds for a globe radius callback produced by
 * `prepareHumanGlobeRadius`, enabling zero-drift chord-clearance early-outs in
 * `prepareHumanLidChords`.
 */
export interface IHumanGlobeRadiusBound {
  /** Global maximum radius over `[0, pi]` when the meridian spans both poles, else `Infinity`. */
  readonly maxRadius: number;
  /** Upper bound on `radius(r(t))` over all `t in [0, 1]` along segment `(p, q)`, or `Infinity`. */
  maxAlongSegment(
    px: number,
    py: number,
    pz: number,
    qx: number,
    qy: number,
    qz: number,
  ): number;
}
