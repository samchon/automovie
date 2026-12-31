import type { IAutoMovieResolvedPieces } from "@automovie/interface";

import type { IContactMotion } from "../mass-movement/IContactMotion";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import type { IKeptMotion } from "./IKeptMotion";

/**
 * Take from contacts what a later look compares, without the movement that they were read from.
 *
 * A contact that follows a frame holds the whole movement, to read that frame between its knots. An
 * answer that kept it would hold every curve of an earlier look, and a change of any other body
 * would look like one of the contact. The next look compares the bodies of the frame by themselves.
 */
export function keptContacts(contacts: readonly IMovingContact[]): readonly IMovingContact[] {
  return contacts.map((contact): IMovingContact => {
    const motion: IContactMotion | null = contact.moves;
    const frame = motion?.transport?.frame;
    // A common centre has fixed axes. Its support reads the source bodies on each part and at
    // the anchor. A change from rest to a fitted displacement elsewhere leaves that part intact.
    const moves: IAutoMovieResolvedPieces | null = !contact.patches &&
      frame?.type === "derived" && frame.rule.type === "mass" ? null : keptMotion(motion);
    if (!contact.patches) return { ...contact, moves };
    const [bearing, borne] = contact.patches.motions;
    const patches: NonNullable<IMovingContact["patches"]> = {
      ...contact.patches,
      motions: [keptMotion(bearing), keptMotion(borne)],
    };
    return { ...contact, moves, patches };
  });
}

function keptMotion(motion: IContactMotion | null): IAutoMovieResolvedPieces | null {
  if (!motion?.transport) return motion;
  const { transport, ...curves } = motion;
  const { frame, from, turns, tolerance } = transport;
  const kept: IKeptMotion = { ...curves, law: { frame, from, turns, ...(tolerance && { tolerance }) } };
  return kept;
}
