/**
 * Unified lumbopelvic forward-flexion rhythm (Esola et al. 1996, Spine
 * 21(1):71-78): over sagittal forward bending, pelvic tilt supplies 64% of
 * total inclination and the lumbar/thoracic spine supplies the remaining 36%
 * in a 28:8 ratio (`lumbar / spinal = 28 / 36`).
 */
export const lumbopelvicRhythm = {
  pelvisShare: 0.64,
  lumbarShare: 0.28,
  thoracicShare: 0.08,
  spinalShare: 0.36,
  lumbarOfSpinal: 28 / 36,
  cumulativeShares: [0.64, 0.92, 1] as const,

  /** Pelvic pitch contribution for a total sagittal flexion angle (deg or rad). */
  pelvisPitch(angle: number, share: "hips" | "spine" | "rhythm"): number {
    if (share === "spine") return 0;
    if (share === "rhythm" && angle > 0) return 0.64 * angle;
    return angle;
  },

  /** Maximum total sagittal flexion angle permitted by hip and spinal limits. */
  maxTotalFlexion(
    hipLimit: number,
    spineLimit: number,
    share: "hips" | "spine" | "rhythm",
  ): number {
    if (share === "spine") return spineLimit;
    if (share === "rhythm") return Math.min(hipLimit / 0.64, spineLimit / 0.36);
    return hipLimit;
  },

  /** Maximum total flexion when pelvic tilt is coupled with ankle tilt `tilt`. */
  maxCoupledFlexion(
    hipLimit: number,
    ankleTilt: number,
    maxTotal: number,
    useRhythm: boolean,
  ): number {
    return useRhythm
      ? Math.min((hipLimit + ankleTilt) / 0.64, maxTotal)
      : hipLimit + ankleTilt;
  },

  /**
   * Partition a spinal flexion delta across `spine` (lumbar) and `chest`
   * (thoracic) in the 28:8 ratio clamped to their feasible clinical intervals.
   */
  splitSpinalFlexion(
    spineEntry: number,
    chestEntry: number,
    delta: number,
    spineRange: { readonly min: number; readonly max: number },
    chestRange: { readonly min: number; readonly max: number },
  ): { readonly spine: number; readonly chest: number } | undefined {
    const total: number = spineEntry + chestEntry + delta;
    if (
      total < spineRange.min + chestRange.min ||
      total > spineRange.max + chestRange.max
    )
      return undefined;
    const spine: number = Math.max(
      spineRange.min,
      total - chestRange.max,
      Math.min(
        spineRange.max,
        total - chestRange.min,
        spineEntry + (28 / 36) * delta,
      ),
    );
    return { spine, chest: total - spine };
  },
} as const;
