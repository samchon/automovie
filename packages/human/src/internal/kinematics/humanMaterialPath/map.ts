import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";
import type { AutoMovieHumanMaterialPath } from "../../../generation/AutoMovieHumanMaterialPath";

type IPath = AutoMovieHumanMaterialPath.IPath;

export function map(
  reference: IPath,
  person: IPath,
  hold?: IHold,
): AutoMovieHumanPathRuns.IMap {
  if (reference.centres.length !== person.centres.length) throw new Error("material path: the two paths name different centres");
  const [from, to]: number[][] =
    reference.centres.length < 3
      ? [
          [0, AutoMovieHumanPathRuns.length(reference.centres)],
          [0, AutoMovieHumanPathRuns.length(person.centres)],
        ]
      : [
          AutoMovieHumanPathRuns.joints(reference.centres, reference.halves),
          AutoMovieHumanPathRuns.joints(person.centres, person.halves),
        ];
  const halves: readonly number[] = reference.centres.length < 3
    ? []
    : reference.halves;
  if (hold === undefined) return AutoMovieHumanPathRuns.smooth(from!, to!, halves);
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
  return AutoMovieHumanPathRuns.cornered(
    [0, hold.station, ...from!.slice(kept)],
    [0, hold.station, ...to!.slice(kept)],
    [hold.window, ...halves.slice(kept - 1)],
  );
}

type IHold = AutoMovieHumanMaterialPath.IHold;
