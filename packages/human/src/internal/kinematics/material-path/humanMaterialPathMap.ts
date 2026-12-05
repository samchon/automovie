import type { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";
import type { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import { humanPathRunsCornered } from "../path-runs/humanPathRunsCornered";
import { humanPathRunsJoints } from "../path-runs/humanPathRunsJoints";
import { humanPathRunsLength } from "../path-runs/humanPathRunsLength";
import { humanPathRunsSmooth } from "../path-runs/humanPathRunsSmooth";

type IPath = AutoMovieHumanMaterialPath.IPath;

/**
 * The material map of a jointed family from the reference's path to a person's: its run ends are the exact joints of each path
 * (`AutoMovieHumanPathRuns.joints`) and each interior end's blend window is the reference turn's own half length, the stretch the
 * joint already bends over. Paths whose joints are the same numbers give the shared identity.
 *
 * @param reference The reference path's centres and turn half lengths.
 * @param person The person's path: the same centres through the person's frames, with the turns' half lengths at the person.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A segment's length moves its far joint, its run's stations keep their place within the run and the next run translates (the limb law's station law, #3151 step 2), made twice differentiable across each turn.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Two joint readings handed to the one smooth map.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Unequal centre counts are refused; an inadmissible path and overlapping windows are refused by their owners.
 * @evidence contracts/development/implementation.md#efficient-algorithms Two path preparations and one tridiagonal solve, linear in the centres.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Equal joints share the identity map.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The map retains two run arrays, the windows and the solved ratios.
 * @evidence contracts/development/common.md#meaningful-documentation Names the run ends, the windows and the identity case.
 */
export function humanMaterialPathMap(
  reference: IPath,
  person: IPath,
  hold?: IHold,
): AutoMovieHumanPathRuns.IMap {
  if (reference.centres.length !== person.centres.length) throw new Error("material path: the two paths name different centres");
  const [from, to]: number[][] =
    reference.centres.length < 3
      ? [
          [0, humanPathRunsLength(reference.centres)],
          [0, humanPathRunsLength(person.centres)],
        ]
      : [
          humanPathRunsJoints(reference.centres, reference.halves),
          humanPathRunsJoints(person.centres, person.halves),
        ];
  const halves: readonly number[] = reference.centres.length < 3
    ? []
    : reference.halves;
  if (hold === undefined) return humanPathRunsSmooth(from!, to!, halves);
  // A root may hold past interior run ends (the arm's, past its shoulder turn); those ends stand at the same stations on both
  // paths, since everything before the held end is the host's and does not move with the bone.
  const kept: number = from!.findIndex(
    (s: number, k: number): boolean => k > 0 && s > hold.station,
  );
  if (hold.station <= 0 || hold.window < 0 || kept < 1 || hold.station >= to![kept]!)
    throw new Error("material path: the held root must end inside the path on both paths");
  for (let k: number = 1; k < kept; ++k)
    if (Math.abs(from![k]! - to![k]!) > 1e-9 * Math.max(1, from![k]!))
      throw new Error("material path: a run end inside the held root moved: " + from![k] + " to " + to![k]);

  // The held root is a run of its own with the same end on both paths. Its map is cornered, not solved across the windows, so the
  // root keeps every station exactly up to its window: a solved map lends each run a little of its neighbours' ratios.
  return humanPathRunsCornered(
    [0, hold.station, ...from!.slice(kept)],
    [0, hold.station, ...to!.slice(kept)],
    [hold.window, ...halves.slice(kept - 1)],
  );
}

type IHold = AutoMovieHumanMaterialPath.IHold;
