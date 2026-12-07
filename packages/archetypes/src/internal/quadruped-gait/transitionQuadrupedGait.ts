import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { positiveQuadrupedLocomotion } from "./positiveQuadrupedLocomotion";
import { refuseQuadrupedLocomotion } from "./refuseQuadrupedLocomotion";

/**
 * Admit ordered gait ranges and copy the existing owner's closed change-rule
 * vocabulary.
 */
export function transitionQuadrupedGait(
  rule: IAutoMovieGaitTable.IChange | undefined,
  previous: AutoMovieArchetypeQuadrupedGait.IGait | undefined,
  rows: readonly IAutoMovieGaitTable.IRow[],
  axis: string,
): IAutoMovieGaitTable.IChange | undefined {
  if (previous === undefined) {
    if (rule !== undefined)
      refuseQuadrupedLocomotion(
        `${axis}.change`,
        rule,
        "omit a change rule on the slowest gait",
      );
    return undefined;
  }

  // Measured gait ranges may nest; order concerns their starting speeds,
  // while the declared transition rule owns their common speed domain.
  if (rows[0]!.speed <= previous.rows[0]!.speed)
    refuseQuadrupedLocomotion(
      `${axis}.rows`,
      rows,
      "increase the minimum gait speed in gait order",
    );
  if (rule === undefined)
    refuseQuadrupedLocomotion(`${axis}.change`, rule, "declare the faster gait's change rule");
  if (rule.type === "speed") {
    positiveQuadrupedLocomotion(rule.speed, `${axis}.change.speed`);
    return { type: "speed", speed: rule.speed };
  }
  if (rule.type === "froude") {
    positiveQuadrupedLocomotion(rule.froude, `${axis}.change.froude`);
    return { type: "froude", froude: rule.froude };
  }
  if (rule.type === "mass") {
    positiveQuadrupedLocomotion(rule.speed, `${axis}.change.speed`);
    positiveQuadrupedLocomotion(rule.mass, `${axis}.change.mass`);
    return {
      type: "mass",
      speed: rule.speed,
      mass: rule.mass,
      exponent: rule.exponent,
    };
  }
  if (rows[0]!.speed > previous.rows[previous.rows.length - 1]!.speed)
    refuseQuadrupedLocomotion(
      `${axis}.change`,
      rule,
      "supply intersecting speed ranges for an overlap transition",
    );
  return { type: "overlap" };
}
