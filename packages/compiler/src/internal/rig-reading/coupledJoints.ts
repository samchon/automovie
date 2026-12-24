import { AutoMovieGeometryAffordanceAdmissionOperations } from "@automovie/geometry";

import type { IModelSource } from "./IModelSource";

const couplingLeaders = AutoMovieGeometryAffordanceAdmissionOperations.couplingLeaders;

/**
 * Name each joint of a model that a coupling reads or moves.
 *
 * Such a joint keeps its coordinate where it is held at 0. Its law then still binds the
 * other one, whose value would be free without it.
 */
export function coupledJoints(
  { affordances, statedRig }: Pick<IModelSource, "affordances" | "statedRig">,
): ReadonlySet<string> {
  const coupled: Set<string> = new Set();
  for (const { id, follows } of affordances)
    if (follows !== undefined)
      for (const leader of couplingLeaders(follows)) coupled.add(id).add(leader);
  for (const tie of statedRig?.couplings ?? []) {
    if (tie.type === "table" || tie.type === "rod")
      coupled.add(tie.leader.of).add(tie.follower.of);
    else if (tie.type === "sum")
      for (const { coordinate, times } of tie.terms) {
        coupled.add(coordinate.of);
        if (times) coupled.add(times.of);
      }
    else if (tie.type === "swing") coupled.add(tie.follower.of);
    else if (tie.type === "latch") coupled.add(tie.locked.of).add(tie.by.of);
  }
  return coupled;
}
