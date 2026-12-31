import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { frameBodies } from "../solve-order/frameBodies";
import { listAtoms } from "../staging-reading/listAtoms";
import { asksForForces } from "./asksForForces";

interface IForces {
  readonly weighed: Set<number>;
  readonly effort: Set<number>;
  readonly power: Set<number>;
}

/** Select the operands of each force measure, excluding other predicates and goal freedoms. */
export function forceBodies(
  staging: IAutoMovieResolvedStaging,
  one: IAutoMovieResolvedStatement,
): IForces | undefined {
  if (!asksForForces(one)) return undefined;
  const weighed = new Set<number>();
  const effort = new Set<number>();
  const power = new Set<number>();
  for (const atom of listAtoms(one)) {
    const type = atom.owner["type"];
    if (atom.type === "coordinate" && type === "effort") effort.add(atom.use.body);
    else if (atom.type === "body" && type === "power") power.add(atom.body);
    else if (atom.type === "body" && type === "support") weighed.add(atom.body);
    else if (atom.type === "statement" && type === "load") {
      const relation = staging.statements[atom.statement]!;
      for (const frame of relation.frames.slice(0, 2))
        for (const body of frameBodies(frame))
          if (!staging.bodies[body]!.fixed) weighed.add(body);
    }
  }
  return { weighed, effort, power };
}
