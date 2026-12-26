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
        share: load?.type === "share" ? statedMost(load.share) : null,
      }];
    },
  );
  const steps: Map<number, number> = new Map([[-1, 0]]);
  bodies.forEach(({ fixed }, body) => {
    if (fixed) steps.set(body, 0);
  });
  // Each turn reaches at least one body more, or it is the last one.
  for (let step: number = 1, before: number = -1; before !== steps.size; ++step) {
    before = steps.size;
    const reached: readonly number[] = edges.flatMap(({ ends: [a, b] }) => [
      ...(steps.get(a) === step - 1 && !steps.has(b) ? [b] : []),
      ...(steps.get(b) === step - 1 && !steps.has(a) ? [a] : []),
    ]);
    reached.forEach((body) => steps.set(body, step));
  }

  const borne = (body: number): readonly IBearingEdge[] =>
    edges.flatMap((edge): readonly IBearingEdge[] => {
      const side: number = edge.ends.indexOf(body);
      if (side === -1) return [];
      const bearer = (1 - side) as 0 | 1;
      return steps.has(body) && steps.get(edge.ends[bearer])! < steps.get(body)!
        ? [{ ...edge, bearer }]
        : [];
    });
  const pull: number = AutoMovieGeometryVector3.length(staging.gravity);
  /** The weight of a body with everything above it. Whoever stands on it is farther away, so it ends. */
  const weightOf = (body: number): number | null =>
    edges.reduce<number | null>(
      (sum, { relation, ends }) => {
        const above: number | undefined = ends.find((one) => one !== body);
        if (
          sum === null ||
          above === undefined ||
          !ends.includes(body) ||
          !(steps.has(above) && steps.has(body) && steps.get(above)! > steps.get(body)!)
        )
          return sum;
        const load: IBearing | undefined = loadsOf(above).find(
          (one) => one.relation === relation,
        );
        if (load === undefined) return sum;
        return load.weight === null ? null : sum + load.weight;
      },
      bodies[body]!.rig.mass === null ? null : bodies[body]!.rig.mass! * pull,
    );
  const known: Map<number, readonly IBearing[]> = new Map();
  /** What the relations bear on which one body stands. */
  function loadsOf(body: number): readonly IBearing[] {
    const before: readonly IBearing[] | undefined = known.get(body);
    if (before !== undefined) return before;
    const own: readonly IBearingEdge[] = borne(body);
    const weight: number | null = own.length === 0 ? 0 : weightOf(body);
    const open: number = own.filter(({ share }) => share === null).length;
    const left: number = Math.max(
      0,
      1 - own.reduce((sum, { share }) => sum + (share ?? 0), 0),
    );
    const loads: readonly IBearing[] = own.map(({ relation, bearer, share }) => ({
      relation,
      bearer,
      weight: weight === null ? null : weight * (share ?? left / open),
    }));
    known.set(body, loads);
    return loads;
  }
  return bodies.flatMap((_, body) => loadsOf(body));
}

/** A relation between two bodies, -1 for the world. */
interface IEdge {
  readonly relation: number;
  readonly ends: readonly [a: number, b: number];

  /** The stated share of the weight, or `null`. */
  readonly share: number | null;
}

/** A relation on which the other end stands. */
interface IBearingEdge extends IEdge {
  readonly bearer: 0 | 1;
}
