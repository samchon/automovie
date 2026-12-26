import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { bodyOfLink } from "../frame-owners/bodyOfLink";

/**
 * Leave of some solids the pairs that one of some bodies belongs to, or `null` when there are none.
 *
 * A pose that moves neither side of a pair can do nothing for it, and its question then does not hold it.
 * When `scope` is given for one solved part, explicit clearance/inside `goal` pairs belonging to other
 * parts are excluded (so they never leak into `kept` separation rows), and kept pairs whose links are
 * unmovable by the part's unknowns are omitted.
 *
 * @param all Number of the first link of each body, also of those that `solids` leaves out.
 * @param without Bodies whose pairs are left out whatever else they belong to.
 */
export function solidsOf(
  solids: Solids,
  all: Int32Array,
  bodies: ReadonlySet<number>,
  without: ReadonlySet<number> = new Set(),
  required: ReadonlySet<number> = new Set(),
  scope?: ISolidsScope,
): Solids {
  if (solids === null) return null;
  let movedByBody: Map<number, Uint8Array | null> | null = null;
  if (scope !== undefined) {
    movedByBody = new Map();
    for (let i: number = 0; i < scope.unknowns.length; ++i) {
      const { body, root, coordinates } = scope.unknowns[i]!;
      if (root) {
        movedByBody.set(body, null);
        continue;
      }
      const existing = movedByBody.get(body);
      if (existing === null) continue;
      const rig = scope.staging.bodies[body]?.rig;
      if (rig === undefined) continue;
      const mask: Uint8Array = existing ?? new Uint8Array(rig.links.length);
      for (let k: number = 0; k < coordinates.length; ++k) {
        const coord = rig.coordinates[coordinates[k]!];
        if (coord === undefined || coord.link < 0) continue;
        const linkInfo = rig.links[coord.link];
        if (linkInfo === undefined) continue;
        const last: number = Math.min(linkInfo.last, rig.links.length - 1);
        for (let l: number = coord.link; l <= last; ++l) mask[l] = 1;
      }
      movedByBody.set(body, mask);
    }
  }
  const linkMoves = (body: number, globalLink: number): boolean => {
    if (movedByBody === null) return bodies.has(body);
    const entry = movedByBody.get(body);
    if (entry === undefined) return false;
    if (entry === null) return true;
    const start: number = all[body]!;
    if (start < 0) return false;
    const local: number = globalLink - start;
    return local >= 0 && local < entry.length && entry[local] === 1;
  };
  const read: Set<number> = new Set();
  const pairs: NonNullable<Solids>["pairs"] = solids.pairs.filter((
    { pair, statement },
  ) => {
    if (
      scope !== undefined &&
      statement !== null &&
      scope.staging.statements[statement]?.statement.type === "goal" &&
      !required.has(statement)
    )
      return false;
    const bodyA: number = bodyOfLink(all, pair.a);
    const bodyB: number = bodyOfLink(all, pair.b);
    const counts: boolean =
      (statement !== null && required.has(statement)) ||
      ((linkMoves(bodyA, pair.a) || linkMoves(bodyB, pair.b)) &&
        !without.has(bodyA) &&
        !without.has(bodyB));
    if (counts) {
      read.add(bodyA);
      read.add(bodyB);
    }
    return counts;
  });
  return pairs.length === 0
    ? null
    : {
        ...solids,
        pairs,
        first: all.map((begin, body) => (read.has(body) ? begin : -1)),
      };
}

interface ISolidsScope {
  readonly staging: Pick<IAutoMovieResolvedStaging, "bodies" | "statements">;
  readonly unknowns: readonly IAutoMovieResolvedPart.IUnknown[];
}

type Solids = AutoMovieKinematicsPoseSolve.IProps["solids"];
