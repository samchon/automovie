import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IFrameScene } from "../frame-reading/IFrameScene";

/**
 * Find the body to which a link among all solids belongs.
 *
 * @param first Number of the first link of each body, or -1.
 * @returns The number of the body, or -1.
 */
export function bodyOfSolid(first: Int32Array, solid: number): number {
  let found: number = -1;
  let bestStart: number = -1;
  for (let body: number = 0; body < first.length; ++body) {
    const start: number = first[body]!;
    if (start >= 0 && start <= solid && (found < 0 || start > bestStart)) {
      found = body;
      bestStart = start;
    }
  }
  return found;
}

/** Index the packed links once per set of solids, even when bodies are out of order. */
export function prepareSolidOwners(
  { first, bodies }: AutoMovieKinematicsStatementMeasuring.ISolids,
) {
  const owners = new Int32Array(bodies.links.length).fill(-1);
  const placed: number[] = [];
  for (let body = 0; body < first.length; ++body) {
    const start = first[body]!;
    if (start < 0) continue;
    placed.push(body);
    if (start < owners.length && owners[start] === -1) owners[start] = body;
  }
  let owner = -1;
  for (let i = 0; i < owners.length; ++i) {
    if (owners[i] !== -1) owner = owners[i]!;
    else owners[i] = owner;
  }
  // Preserve the original diagnostic for an out-of-range link.
  const find = (solid: number): number => owners[solid] ?? bodyOfSolid(first, solid);
  return Object.assign(find, { placed });
}

/** Both sweep paths need the same links, irrespective of the order of pairs. */
export function visitSolidLinks(
  solids: AutoMovieKinematicsStatementMeasuring.ISolids,
  bodies: IFrameScene["bodies"],
  add: (body: number, link: number) => void,
  owner = prepareSolidOwners(solids),
  numbers?: readonly number[],
): void {
  const visit = (solid: number): void => {
    const body = owner(solid);
    if (body < 0) return;
    const link = solid - solids.first[body]!;
    if (link >= 0 && link < bodies[body]!.rig.links.length) add(body, link);
  };
  for (const index of numbers ?? solids.pairs.keys()) {
    const { pair } = solids.pairs[index]!;
    visit(pair.a);
    visit(pair.b);
  }
}
