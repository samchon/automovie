import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { writeOutside } from "../outside-influence/writeOutside";
import type { ILaidRun } from "../piece-joining/ILaidRun";
import { runName } from "./runName";

/**
 * Give the loads of some runs to the bodies that they push.
 *
 * The loads of a run that was played before from the same second are replaced.
 */
export function loadRuns(
  timed: ITimed,
  { pieces, outside }: Pick<IMovement, "pieces" | "outside">,
  laid: readonly ILaidRun[],
): IMovement["outside"] {
  const loads: IMovement["outside"]["loads"] = laid.map(({ members, run }) => ({
    of: runName(members, run.interval),
    forces: run.loads.length === 0
      ? []
      : writeOutside(timed, pieces, { applied: run.loads, pushes: [] }).forces,
  }));
  return {
    ...outside,
    loads: [
      ...outside.loads.filter(({ of }) => !loads.some((one) => one.of === of)),
      ...loads,
    ],
  };
}
