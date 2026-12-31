import type { AutoMoviePhysicsBalance } from "@automovie/physics";

import type { IBearingQuestion } from "./IBearingQuestion";

/** Tell each corner of some contacts as one point that bears within its round friction cone. */
export function listRoundContacts(
  contacts: IBearingQuestion["contacts"],
): readonly IRoundContact[] {
  return contacts.flatMap(({ corners, normal, friction, pull }, owner) =>
    corners.map((point) => ({
      point,
      normal: normal ?? { x: 0, y: 1, z: 0 },
      friction: normal && friction !== null ? friction : Infinity,
      pull: normal ? (pull ?? 0) : Infinity,
      owner,
    })),
  );
}

/** One corner with the number of its contact. */
interface IRoundContact extends AutoMoviePhysicsBalance.ISupportContact {
  readonly owner: number;
}
