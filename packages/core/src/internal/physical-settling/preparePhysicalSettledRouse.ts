import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import { ZERO } from "../vectors/vector3/ZERO";
import type { IPhysicalSettledMembership } from "./IPhysicalSettledMembership";

/**
 * Prepare a settled body's return to the solver at its held pose, at rest. The
 * previous pose follows the held one, so the substep's velocity derivation
 * reads no motion, and the inverse inertia is frozen as prediction freezes a
 * dynamic body's, which matters when the body wakes after prediction.
 */
export function preparePhysicalSettledRouse(
  bound: IAutoMovieCorePhysicalBinding,
  membership: IPhysicalSettledMembership,
  at: number,
): () => void {
  return (): void => {
    const held: Readonly<Record<string, IAutoMoviePhysicalSegmentState>> =
      bound.settled[at]!;
    for (const [segment, rigid] of bound.segments[at]!.entries()) {
      const state: IAutoMoviePhysicalSegmentState =
        held[bound.bones[at]![segment]!]!;
      rigid.place(state.position, state.rotation);
      rigid.previousCenter = { ...rigid.center };
      rigid.previousOrientation = { ...rigid.orientation };
      rigid.setLinvel(ZERO);
      rigid.setAngvel(ZERO);
      rigid.setDynamic(true);
      rigid.freezeInverseInertia();
    }
    membership.write(at, undefined);
    bound.still[at] = 0;
  };
}
