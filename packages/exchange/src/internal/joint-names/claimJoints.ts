import type { IAutoMovieJointNaming } from "../../motion/IAutoMovieJointNaming";
import type { IAutoMovieJointRig } from "../../motion/IAutoMovieJointRig";

/**
 * Reads which nodes name which joints of a rig under the convention that
 * describes the hierarchy best.
 *
 * A convention scores one point for each name it finds below the joint its rig
 * expects, or with no expected ancestor at all. The main joints are scored among
 * themselves, so a misplaced other joint never costs them a point. The higher main
 * score wins, then the higher score over every joint. Of conventions that fit
 * equally well, each node keeps the joint on which those that read it agree. Every
 * node that claims a joint is listed in node order.
 *
 * Scores node names against standard rig naming tables by matching hierarchy
 * ancestors so the best-fitting convention wins.
 *
 * @param names Each node's name, or null for a node that cannot be a joint.
 * @param parents Each node's parent index, an acyclic forest.
 */
export function claimJoints<Joint extends string>(
  names: readonly (string | null)[],
  parents: readonly (number | undefined)[],
  rig: IAutoMovieJointRig<Joint>,
): Map<Joint, number[]> {
  const canonical: (string | null)[] = names.map(
    (name: string | null): string | null =>
      name === null || rig.canonicalize === undefined
        ? name
        : rig.canonicalize(name),
  );
  // A name that repeats is scored at its first node alone.
  const met: Set<string | null> = new Set<string | null>([null]);
  const scored: boolean[] = canonical.map((name: string | null): boolean => {
    const first: boolean = met.has(name) === false;
    met.add(name);
    return first;
  });
  let best: Reading<Joint>[] = [];
  let bestMain: number = 0;
  let bestAll: number = 0;
  for (const naming of rig.namings) {
    const reading: Reading<Joint> = readNames(names, canonical, naming);
    const main: Reading<Joint> = reading.map(
      (joint: Joint | undefined): Joint | undefined =>
        joint !== undefined && rig.main.has(joint) ? joint : undefined,
    );
    if (naming.complete === true) {
      const presentMain: Set<Joint | undefined> = new Set(main);
      let missing: boolean = false;
      for (const joint of rig.main) {
        if (!presentMain.has(joint)) {
          missing = true;
          break;
        }
      }
      if (missing) continue;
    }
    const mainScore: number = countPlaced(main, scored, parents, rig.parents);
    if (mainScore < bestMain) continue;
    const allScore: number = countPlaced(reading, scored, parents, rig.parents);
    if (allScore === 0 || (mainScore === bestMain && allScore < bestAll))
      continue;
    if (mainScore > bestMain || allScore > bestAll) best = [];
    best.push(reading);
    bestMain = mainScore;
    bestAll = allScore;
  }

  const claims: Map<Joint, number[]> = new Map();
  for (const node of names.keys()) {
    const read: Set<Joint | undefined> = new Set(
      best.map((reading: Reading<Joint>): Joint | undefined => reading[node]),
    );
    read.delete(undefined);
    const [joint]: (Joint | undefined)[] = [...read];
    if (joint === undefined || read.size > 1) continue;
    const nodes: number[] | undefined = claims.get(joint);
    if (nodes === undefined) claims.set(joint, [node]);
    else nodes.push(node);
  }
  return claims;
}

/** Each node's joint under one convention. */
type Reading<Joint extends string> = readonly (Joint | undefined)[];

function readNames<Joint extends string>(
  names: readonly (string | null)[],
  canonical: readonly (string | null)[],
  naming: IAutoMovieJointNaming<Joint>,
): Reading<Joint> {
  return names.map((name: string | null, node: number): Joint | undefined =>
    name === null ? undefined : naming.jointOf(name, canonical[node]!),
  );
}

/**
 * Counts the scored names whose nearest read ancestor is their joint's nearest
 * ancestor in the rig that the reading holds, or that have no such ancestor.
 */
function countPlaced<Joint extends string>(
  reading: Reading<Joint>,
  scored: readonly boolean[],
  parents: readonly (number | undefined)[],
  rig: Readonly<Record<Joint, Joint | null>>,
): number {
  const present: Set<Joint | undefined> = new Set(reading);
  const maxHops: number = Object.keys(rig).length;
  const nearestAncestor: (number | null | undefined)[] = new Array(
    reading.length,
  );
  function resolveAncestor(node: number): number | null {
    const cached: number | null | undefined = nearestAncestor[node];
    if (cached !== undefined) return cached;
    nearestAncestor[node] = null;
    const parent: number | undefined = parents[node];
    const resolved: number | null =
      parent === undefined
        ? null
        : reading[parent] !== undefined
          ? parent
          : resolveAncestor(parent);
    nearestAncestor[node] = resolved;
    return resolved;
  }
  let count: number = 0;
  for (const [node, joint] of reading.entries()) {
    if (joint === undefined || !scored[node]) continue;
    let expected: Joint | null = rig[joint];
    let hops: number = 0;
    while (expected !== null && !present.has(expected)) {
      if (++hops > maxHops) {
        expected = null;
        break;
      }
      expected = rig[expected];
    }
    const ancestor: number | null = resolveAncestor(node);
    if (
      expected === null ||
      (ancestor !== null && reading[ancestor] === expected)
    )
      ++count;
  }
  return count;
}
