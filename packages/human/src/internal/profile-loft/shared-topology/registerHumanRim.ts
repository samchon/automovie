import type { HumanQuadManifoldBuilder } from "./HumanQuadManifoldBuilder";
import { fitHumanJoin } from "./fitHumanJoin";

/**
 * Continue a short opening from the exterior to its lining.
 *
 * The two trim courses are already consecutive. Register the cubic and
 * its endpoint derivatives for the joint fit without inserting a second
 * copy of either rim or rounding away the neighbouring relief.
 */
export function registerHumanRim(
  builder: HumanQuadManifoldBuilder,
  name: string,
  before: readonly number[],
  start: readonly number[],
  end: readonly number[],
  after: readonly number[],
): void {
  for (let k: number = 0; k < start.length; ++k)
    fitHumanJoin(builder, builder.getPosition(before[k]!), start[k]!, [], end[k]!,
      builder.getPosition(after[k]!), name);
}
