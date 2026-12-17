import type { IHumanClearanceSample } from "./IHumanClearanceSample";
import type { IHumanNeutralShoulderParams } from "./IHumanNeutralShoulderParams";

/**
 * Compute the minimum glenohumeral abduction angle (radians in `[0, pi/2]`)
 * required for the hanging distal arm to clear ipsilateral trunk and leg skin
 * samples by `params.clearanceGapMm`.
 *
 * Mathematical basis (`Derived` rigid pendulum clearance with `ESTIMATE` skin
 * gap and spatial bin widths):
 * - For a rigid pendulum swinging outward in the coronal (Y-Z) plane about the
 *   glenohumeral joint, a point at depth `d > 0` with medial arm reach `m`
 *   clears a body skin point at lateral coordinate `z` by gap `g` when
 *   `d * sin(theta) >= z + m + g`, yielding
 *   `sin(theta) = clamp(max (z + m + g) / d, 0, 1)`.
 * - Spatial hashing over `(depthBinMm, forwardBinMm)` with 3x3 neighbor lookup
 *   pairs only arm and body points occupying overlapping depth and AP bands,
 *   so an anteriorly projecting thumb does not force unnecessary clearance over
 *   the posterior hip.
 *
 * @param armSamples Medial arm reach samples below the elbow (`reachMm = -z_humerus`).
 * @param bodySamples Ipsilateral body skin samples (`reachMm = z_thorax_rel`).
 * @param params Injectable spatial bin and clearance gap parameters.
 * @returns Minimum abduction angle in radians, clamped to `[0, pi/2]`.
 */
export function solveHumanShoulderClearanceAngle(
  armSamples: readonly IHumanClearanceSample[],
  bodySamples: readonly IHumanClearanceSample[],
  params: IHumanNeutralShoulderParams,
): number {
  if (!Number.isFinite(params.depthBinMm) || params.depthBinMm <= 0 ||
      !Number.isFinite(params.forwardBinMm) || params.forwardBinMm <= 0)
    throw new Error("neutral shoulder bin dimensions must be positive");
  if (!Number.isFinite(params.clearanceGapMm) || params.clearanceGapMm < 0)
    throw new Error("neutral shoulder clearance gap must be non-negative");

  function binKey(depth: number, forward: number): string {
    return `${Math.floor(depth / params.depthBinMm)},${Math.floor(forward / params.forwardBinMm)}`;
  }

  const reach: Map<string, number> = new Map();
  for (const sample of armSamples) {
    const key: string = binKey(sample.depthMm, sample.forwardMm);
    reach.set(key, Math.max(reach.get(key) ?? -Infinity, sample.reachMm));
  }

  let widest: number = 0;
  for (const body of bodySamples) {
    if (body.depthMm <= 0) continue;
    for (const dy of [-1, 0, 1])
      for (const dx of [-1, 0, 1]) {
        const medial: number | undefined = reach.get(
          binKey(
            body.depthMm + dy * params.depthBinMm,
            body.forwardMm + dx * params.forwardBinMm,
          ),
        );
        if (medial !== undefined)
          widest = Math.max(
            widest,
            (body.reachMm + medial + params.clearanceGapMm) / body.depthMm,
          );
      }
  }
  return Math.asin(Math.min(1, widest));
}
