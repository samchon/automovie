import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { statedMost } from "../curve-writing/statedMost";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { IBearing } from "./IBearing";

/**
 * Tell what each of some relations bears while all of them hold.
 *
 * Bodies that are fixed and the world bear everything. Each other body stands on those that are fewer
 * relations away from them than itself. Its weight, with that of all that stands on it, is divided over
 * these relations: by their stated shares, and what is left evenly. Two bodies that are equally far lean on
 * each other with no weight. Speeds and levers count for nothing.
 *
 * @param relations Numbers of the relations that hold together.
 * @returns One entry for each relation on which a body stands.
 */
export function bearingWeights(
  { staging, bodies, statements }: IAutoMovieResolvedStaging,
  relations: Iterable<number>,
  upward: (relation: number, bearer: 0 | 1) => number = () => 1,
): readonly IBearing[] {
  const edges: readonly IEdge[] = Array.from(relations).flatMap(
    (relation): readonly IEdge[] => {
      const { statement, frames } = statements[relation]!;
      if (statement.type !== "relation" || statement.hold?.y?.type === "open")
        return [];
      const [a, b] = frames.slice(0, 2).map((frame) => ownersOfFrame(frame)[0] ?? -1);
      const load = statement.load;
      return [{
        relation,
        ends: [a!, b!],
        force: load?.type === "force" ? statedMost(load.normal) : null,
        share: load?.type === "share" ? statedMost(load.share) : null,
      }];
    },
  );
  const neighbours: IBearingEdge[][] = Array.from({ length: bodies.length + 1 }, () => []);
  for (const edge of edges)
    for (const bearer of [0, 1] as const)
      neighbours[edge.ends[bearer] + 1]!.push({ ...edge, bearer });

  // Visit each directed contact once. A wall cannot provide a shorter route to the ground.
  const order: number[] = [-1];
  const steps = new Int32Array(bodies.length).fill(-1);
  const supports: ISupport[][] = bodies.map(() => []);
  bodies.forEach(({ fixed }, body) => {
    if (!fixed) return;
    order.push(body);
    steps[body] = 0;
  });
  for (const below of order) {
    const depth = below === -1 ? 0 : steps[below]!;
    for (const edge of neighbours[below + 1]!) {
      const { ends, bearer, relation } = edge;
      const body = ends[1 - bearer]!;
      if (body < 0 || (steps[body] !== -1 && steps[body]! <= depth)) continue;
      const lean = upward(relation, bearer);
      if (lean <= 0) continue;
      if (steps[body] === -1) {
        steps[body] = depth + 1;
        order.push(body);
      }
      supports[body]!.push({ ...edge, lean });
    }
  }

  // From the top down, pass the vertical load to the next layer. A stated force is
  // normal to its patch. Only its component against gravity carries the body.
  const pull = AutoMovieGeometryVector3.length(staging.gravity);
  const weights = bodies.map(({ rig: { mass } }) => mass === null ? null : mass * pull);
  const loads: IBearing[][] = bodies.map(() => []);
  for (let i = order.length - 1; i > 0; --i) {
    const body = order[i]!;
    const own = supports[body]!;
    if (own.length === 0) continue;
    const weight = weights[body] ?? null;
    let open = 0;
    let stated = 0;
    for (const { force, share, lean } of own) {
      if (force !== null) stated += force * lean;
      else if (share !== null) stated += share * (weight ?? 0);
      else ++open;
    }
    const rest = open === 0 ? 0 : Math.max(0, (weight ?? 0) - stated) / open;
    for (const { relation, ends, bearer, force, share, lean } of own) {
      const carried = force !== null ? force * lean
        : weight === null ? null : share === null ? rest : weight * share;
      loads[body]!.push({ relation, bearer, weight: carried, normal: force ?? (carried === null ? null : carried * lean) });
      const below = ends[bearer];
      if (below >= 0 && weights[below] !== null)
        weights[below] = carried === null ? null : weights[below]! + carried;
    }
  }
  const rank = new Map(edges.map(({ relation }, index) => [relation, index]));
  return loads.flatMap((row) => row.sort((a, b) => rank.get(a.relation)! - rank.get(b.relation)!));
}

/** A relation between two bodies, -1 for the world. */
interface IEdge {
  readonly relation: number;
  readonly ends: readonly [a: number, b: number];

  /** Normal force in newtons, when declared independently of mass. */
  readonly force: number | null;

  /** The stated share of the weight, or `null`. */
  readonly share: number | null;
}

/** A relation on which the other end stands. */
interface IBearingEdge extends IEdge {
  readonly bearer: 0 | 1;
}

/** A contact able to transmit weight to a nearer layer. */
interface ISupport extends IBearingEdge {
  readonly lean: number;
}
