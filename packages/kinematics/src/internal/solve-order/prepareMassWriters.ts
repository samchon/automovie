import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import { weighLinks } from "../tree-sweep/weighLinks";

/**
 * Find which open joints can move the centre in any pose of a rig.
 *
 * Propagate each link's weight to its ancestors in reverse tree order.
 * A column that happens to vanish in the current pose can still matter
 * after a turn. Keep all columns for coupled coordinates, changing
 * masses and inferred weights whose sweep must still give its findings.
 *
 * @param weigh Gives what the caller has weighed already.
 */
export function prepareMassWriters(
  weigh: (rig: IAutoMovieResolvedRig) => ReturnType<typeof weighLinks> = weighLinks,
): (
  rig: IAutoMovieResolvedRig,
  unknown: IAutoMovieResolvedPart.IUnknown,
) => boolean {
  const known = new Map<IAutoMovieResolvedRig, Uint8Array>();
  return (rig, { root, coordinates }) => {
    if (root) return true;
    let branches = known.get(rig);
    if (!branches) {
      branches = weightedBranches(rig, weigh(rig));
      known.set(rig, branches);
    }
    return coordinates.some((index) => branches[rig.coordinates[index]!.link] !== 0);
  };
}

function weightedBranches(
  rig: IAutoMovieResolvedRig,
  { masses, findings }: ReturnType<typeof weighLinks>,
): Uint8Array {
  const branches = Uint8Array.from(masses, ({ mass }) => Number(mass !== 0));
  if (rig.couplings.length || findings.length || rig.rig.loose?.length ||
    rig.rig.links.some(({ contents }) => contents?.length) ||
    !branches.includes(1)) return branches.fill(1);
  for (let link = branches.length - 1; link > 0; --link)
    if (branches[link]) branches[rig.links[link]!.parent] = 1;
  return branches;
}
