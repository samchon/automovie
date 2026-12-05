import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";
import type { IPhysicalSettledMembership } from "./IPhysicalSettledMembership";

/**
 * Prepare a settled body's return to the solver at its held pose, at rest. The
 * previous pose follows the held one, so the substep's velocity derivation
 * reads no motion, and the inverse inertia is frozen as prediction freezes a
 * dynamic body's, which matters when the body wakes after prediction.
 */
export function preparePhysicalSettledRouse(
  bound: IAutoMovieEnginePhysicalBinding,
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


/** The zero velocity a woken body resumes with. */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
