import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Prepare the solids of all bodies.
 *
 * It reads the rigs alone, so every step and every second of a staging gets the same answer from the
 * record. The work on the steps tells its findings once.
 */
export function prepareSolids(
  { passes, staging }: Pick<ITimed, "passes" | "staging">,
): IPreparedSolids {
  const answer = passes.prepareClearance(staging.staging.id, {
    rigs: staging.bodies.map(({ rig }) => rig),
  });
  if (answer.value === null)
    throw new Error("Solids are always prepared, and what is wrong with one is a finding beside them.");
  return { prepared: answer.value, findings: findingsOf(answer) };
}

/** The solids of all bodies of a staging, and what is wrong with them. */
interface IPreparedSolids {
  readonly prepared: AutoMovieKinematicsClearanceMeasuring.IPrepared;
  readonly findings: readonly IPasses.IFinding[];
}
