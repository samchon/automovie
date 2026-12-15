import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";

/**
 * The sin² weight of a limb's current stance: zero at landing, one at
 * mid-stance, zero again at lift-off and through the swing.
 * @param strides The ride's stride plan; only its landings are read.
 * @param phase The stride phase, cycles.
 * @param limb The limb.
 * @param duty The limb's duty factor, the stance's share of a cycle.
 * @returns The weight, in [0, 1].
 */
export function shareQuadrupedLamenessArchetype(
  strides: Pick<IQuadrupedStridePlanPlan, "landing" | "latest">,
  phase: number,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  duty: number,
): number {
  const landed: number = strides.landing(limb, strides.latest(limb, phase));
  const u: number = (phase - landed) / duty;
  return u >= 0 && u <= 1 ? Math.sin(Math.PI * u) ** 2 : 0;
}
