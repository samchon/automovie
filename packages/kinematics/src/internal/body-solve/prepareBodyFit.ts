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
import { prepareBodyActors } from "./prepareBodyActors";
import { searchBodies } from "./searchBodies";
import { showBodies } from "./showBodies";

/**
 * Prepare whole bodies to answer for what their limbs alone cannot, and for what
 * the layers add to them. Bodies that carry each other's holds change together.
 *
 * @param props.members Those that change together.
 * @param props.events The seconds at which something begins or ends for one of them.
 * @param props.ties What ties two of their parts together, or two parts of one.
 * @param props.solve Gives the solution, by the search or from what is known
 *   already. Nothing of the search runs unless it is called. The search is
 *   called without it.
 * @returns For each member the pose that keeps every limit at an instant, or null
 *   when its reference keeps them all without a layer or its body has no measure.
 *   `turned` tells how a hold that may give was turned from its own frame, null
 *   for one that this solve did not turn. `refusals` name the limits that no
 *   change keeps, whether or not anyone reads the pose there.
 */
export function prepareBodyFit(props: {
  readonly members: readonly IBodyMember[];
  readonly interval: IAutoMovieMotionInterval;
  readonly events: readonly number[];
  readonly ties?: readonly IWearTie[];
  solve?(search: () => IBodySolution | null): IBodySolution | null;
}): {
  readonly movers: readonly (IBodyMover | null)[];
  readonly solution: IBodySolution | null;
  readonly refusals: readonly IBodyRefusal[];
  turned(freedom: IBodyFreedom): Frame | null;
} {
  const { members, interval, events } = props;
  const bodies = prepareBodyActors({ members, end: interval.end, ties: props.ties ?? [] });
  if (!bodies.actors.length) return { movers: members.map(() => null), solution: null, refusals: [], turned: () => null };
  const search = (): IBodySolution | null => searchBodies({ ...bodies, members, interval, events });
  const solution: IBodySolution | null = props.solve ? props.solve(search) : search();
  return { movers: showBodies({ ...bodies, members, end: interval.end, solution }), solution,
    refusals: solution?.refusals ?? [], turned: prepareTurned(solution?.choices ?? new Map()) };
}

/** How a hold was turned from its own frame, seen in that frame. */
function prepareTurned(choices: BodyChoices) {
  return (freedom: IBodyFreedom): Frame | null => choices.has(freedom.id)
    ? placeBodyFreedoms(choices, { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() }, [{ ...freedom, share: 1 }]).frame
    : null;
}
