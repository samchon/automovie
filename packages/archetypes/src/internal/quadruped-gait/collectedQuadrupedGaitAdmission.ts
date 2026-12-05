import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

import { refuseQuadrupedGaitAdmission } from "./refuseQuadrupedGaitAdmission";

/**
 * Admit a table's collected-gait map: each key an explicit-only gait, each
 * value an automatically ordered gait it is collected out of.
 * Parameter collected: The table's map, if any.
 * Parameter order: The admitted automatic gaits.
 * Parameter explicit: The admitted explicit-only gaits.
 * Returns: The copied field to spread into the table, empty when absent.
 * For a key that is not explicit-only or
 * a value that is not ordered.
 */
export function collectedQuadrupedGaitAdmission(
  collectedQuadrupedGaitAdmission: AutoMovieArchetypeQuadrupedGait.ITable["collected"],
  order: readonly AutoMovieArchetypeQuadrupedGait.Gait[],
  explicit: readonly AutoMovieArchetypeQuadrupedGait.Gait[],
): Pick<AutoMovieArchetypeQuadrupedGait.ITable, "collected"> {
  if (collectedQuadrupedGaitAdmission === undefined) return {};
  if (collectedQuadrupedGaitAdmission === null)
    refuseQuadrupedGaitAdmission(
      "table.collected",
      collectedQuadrupedGaitAdmission,
      "map explicit gaits to ordered gaits",
    );
  const copy: Partial<
    Record<
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.Gait
    >
  > = {};
  for (const [kind, parent] of Object.entries(collectedQuadrupedGaitAdmission)) {
    const gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined =
      explicit.find(
        (known: AutoMovieArchetypeQuadrupedGait.Gait): boolean =>
          known === kind,
      );
    if (gait === undefined || parent === undefined || !order.includes(parent))
      refuseQuadrupedGaitAdmission(
        `table.collected.${kind}`,
        parent,
        "collect an explicit gait out of an ordered gait",
      );
    copy[gait] = parent;
  }
  return { collected: copy };
}
