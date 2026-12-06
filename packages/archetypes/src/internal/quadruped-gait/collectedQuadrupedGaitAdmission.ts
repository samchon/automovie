import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

/**
 * Admit a table's collected-gait map: each key an explicit-only gait, each
 * value an automatically ordered gait it is collected out of.
 * @param collected The table's map, if any.
 * @param order The admitted automatic gaits.
 * @param explicit The admitted explicit-only gaits.
 * @returns The copied field to spread into the table, empty when absent.
 * @throws {AutoMovieArchetypeRefusal} For a key that is not explicit-only or
 * a value that is not ordered.
 */
export function collectedQuadrupedGaitAdmission(
  collected: AutoMovieArchetypeQuadrupedGait.ITable["collected"],
  order: readonly AutoMovieArchetypeQuadrupedGait.Gait[],
  explicit: readonly AutoMovieArchetypeQuadrupedGait.Gait[],
): Pick<AutoMovieArchetypeQuadrupedGait.ITable, "collected"> {
  if (collected === undefined) return {};
  const copy: Partial<
    Record<
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.Gait
    >
  > = {};
  for (const [kind, parent] of Object.entries(collected)) {
    const gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined =
      explicit.find(
        (known: AutoMovieArchetypeQuadrupedGait.Gait): boolean =>
          known === kind,
      );
    if (gait === undefined || parent === undefined || !order.includes(parent))
      refuseQuadrupedLocomotion(
        `table.collected.${kind}`,
        parent,
        "collect an explicit gait out of an ordered gait",
      );
    copy[gait] = parent;
  }
  return { collected: copy };
}
