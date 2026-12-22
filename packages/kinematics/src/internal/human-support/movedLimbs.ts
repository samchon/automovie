import type { AutoMovieHumanLimb, IAutoMovieMotionInterval } from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { IHumanAction } from "../human-action/IHumanAction";
import { drivenLimbs } from "../human-goals/drivenLimbs";

/** Read the limbs that other parts of an action move while they do not bear. */
export function movedLimbs(action: IHumanAction): ReadonlySet<AutoMovieHumanLimb> {
  const limbs: Set<AutoMovieHumanLimb> = new Set();
  const driven: ReadonlyMap<string, readonly IAutoMovieMotionInterval[]> | undefined = drivenLimbs([action]).get(action.row.performer);
  for (const limb of Object.keys(BODY_LIMBS) as AutoMovieHumanLimb[]) if (driven?.has(BODY_LIMBS[limb][2])) limbs.add(limb);
  for (const part of action.parts)
    if ((part.type === "strike" || part.type === "reachStrike" || part.type === "offerLimb") && part.props.limb) limbs.add(part.props.limb);
  return limbs;
}
