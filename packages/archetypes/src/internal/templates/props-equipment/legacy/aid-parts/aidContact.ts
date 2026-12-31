import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { placedPort } from "../object-parts/placedPort";

/** Keep the object's carrier and placement when declaring a contact on it. */
export function aidContact(
  place: IObjectPart.IPlaced & Pick<IObjectPart.ISite, "matter">,
  shape: AutoMovieArchetypeContact.IInput["shape"],
): IObjectPart.ISite {
  const { frame: _frame, ...contact } = AutoMovieArchetypeContact.of({
    frame: placedPort(place).frame,
    shape,
  });
  return { ...place, ...contact, holds: contact.holds ?? {} };
}
