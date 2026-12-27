import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IAskedPlace } from "./IAskedPlace";
import type { IPoseProblem } from "./IPoseProblem";
import { firstJointOf } from "./firstJointOf";
import { placeOfAsk } from "./placeOfAsk";

/**
 * List the limbs whose end shall have a place while the root of their body moves.
 *
 * A place that is not asked in all three directions is left out. How far a limb reaches is measured when a
 * pose has to know it, because one that already serves every wish asks for no step.
 */
export function prepareLimbs(
  bodies: readonly IPoseProblem.IBody[],
  asks: Iterable<StatementAsk>,
): ReadonlyMap<StatementAsk, IPoseProblem.IHungLimb> {
  const limbs: Map<StatementAsk, IPoseProblem.IHungLimb> = new Map();
  for (const ask of asks) {
    const placed: IAskedPlace | null = placeOfAsk(ask);
    if (placed === null || placed.parts.length < 3 || placed.b.type !== "fixed")
      continue;
    const { body, link } = placed.b;
    const own: IPoseProblem.IBody | undefined = bodies.find(
      (one) => one.body === body && one.root,
    );
    const first: number = own === undefined
      ? -1
      : firstJointOf(own, link, null);
    if (first < 0) continue;
    const { parent, joint } = own!.rig.links[first]!;
    limbs.set(ask, {
      placed,
      from: {
        type: "fixed",
        body,
        link: parent,
        site: -1,
        transform: own!.rig.rig.joints![joint]!.frame,
      },
    });
  }
  return limbs;
}
