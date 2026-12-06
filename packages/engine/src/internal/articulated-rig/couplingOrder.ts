import type { IAutoMovieJointCoupling } from "@automovie/interface";

import type { IPreparedArticulation } from "./IPreparedArticulation";
import { isScalarJoint } from "./isScalarJoint";

/**
 * The one-axis joints' places in an order where every leader precedes its
 * followers; ties keep parent-first order. A leader must be a one-axis joint
 * of the rig, and a cycle of couplings is refused.
 */
export function couplingOrder<Bone extends string>(
  ordered: readonly IPreparedArticulation<Bone>[],
  places: ReadonlyMap<Bone, number>,
): { resolution: number[]; leaders: number[] } {
  const resolution: number[] = [];
  const leaders: number[] = [];
  const state: ("visiting" | "done")[] = [];
  function visit(at: number): void {
    const node: IPreparedArticulation<Bone> = ordered[at]!;
    const mark: "visiting" | "done" | undefined = state[at];
    if (mark === "done") return;
    if (mark === "visiting")
      throw new RangeError(`Articulated coupling cycle at ${node.bone}`);
    state[at] = "visiting";
    if (node.joint.type !== "fixed" && node.joint.type !== "spherical") {
      const coupling: IAutoMovieJointCoupling | null = node.joint.coupling;
      if (coupling !== null) {
        const leader: number = places.get(coupling.leader as Bone) ?? -1;
        if (!isScalarJoint(ordered[leader]?.joint))
          throw new RangeError(
            `Articulated ${node.bone} follows ${coupling.leader}, no one-axis joint`,
          );
        visit(leader);
        leaders[at] = leader;
      }
      resolution.push(at);
    }
    state[at] = "done";
  }
  for (let at: number = 0; at < ordered.length; at++) visit(at);
  return { resolution, leaders };
}
