import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IWearTie } from "../human-dressing/IWearTie";
import type { BodyChoices } from "./BodyChoices";
import type { IBodyFreedom } from "./IBodyFreedom";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyMover } from "./IBodyMover";
import type { IBodyRefusal } from "./IBodyRefusal";
import type { IBodySolution } from "./IBodySolution";
import { placeBodyFreedoms } from "./placeBodyFreedoms";
import { searchBodies } from "./searchBodies";
import { showBodies } from "./showBodies";

/**
 * Prepare whole bodies to answer for what their limbs alone cannot, and for what
 * the layers add to them. Bodies that carry each other's holds change together.
 *
 * @param props.members Those that change together.
 * @param props.events The seconds at which something begins or ends for one of them.
 * @param props.ties What ties two of their parts together, or two parts of one.
 * @returns For each member the pose that keeps every limit at an instant, or null
 *   when its reference keeps them all without a layer or its body has no measure.
 *   `turned` tells how a hold that may give was turned from its own frame, null
 *   for one that this solve does not know. `refusals` name the limits that no
 *   change keeps, whether or not anyone reads the pose there.
 */
export function prepareBodyFit(props: {
  readonly members: readonly IBodyMember[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  readonly ties?: readonly IWearTie[];
}): {
  readonly movers: readonly (IBodyMover | null)[];
  readonly solution: IBodySolution | null;
  readonly refusals: readonly IBodyRefusal[];
  turned(freedom: IBodyFreedom): Frame | null;
} {
  const { members, interval: { end } } = props;
  const found = searchBodies(props);
  if (!found) return { movers: members.map(() => null), solution: null, refusals: [], turned: () => null };
  return { movers: showBodies({ members, end, ...found }), solution: found.solution,
    refusals: found.solution?.refusals ?? [], turned: prepareTurned(found.choices) };
}

/** How a hold was turned from its own frame, seen in that frame. */
function prepareTurned(choices: BodyChoices) {
  return (freedom: IBodyFreedom): Frame | null => choices.has(freedom.id)
    ? placeBodyFreedoms(choices, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, [{ ...freedom, share: 1 }]).frame
    : null;
}
