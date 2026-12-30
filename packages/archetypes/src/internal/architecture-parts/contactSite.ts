import { AutoMovieArchetypeContact as Contact } from "../../primitives/AutoMovieArchetypeContact";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { placedPort } from "../part-templates/placedPort";

/** Use the public surface and holding directions at a body's declared port. */
export function contactSite(
  shape: Contact.IInput["shape"],
  at: IStandingBodies.Point,
  turn?: IStandingBodies.IPlace["turn"],
): IStandingBodies.ISite {
  const { frame: _frame, ...site } = Contact.of({ shape, frame: placedPort({ at, turn }).frame });
  return { ...site, at, ...(turn === undefined ? {} : { turn }) };
}
