import type {
  IAutoMovieDirections,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { contactSurface } from "./contactSurface";

type Contact = IAutoMovieModelDeclaration.INode<
  IAutoMovieModelJoint | IAutoMovieModelSite,
  string
>;

/**
 * The contacts of a model, each with the `surface` at which it touches and what
 * it `holds`, read from the sizes and the symmetry its author states.
 *
 * What a contact states itself stays as it is. A round handle, bar or rein lets
 * the hand turn about its length, and a round face lets it turn about its
 * normal. Every other contact with a surface holds all six directions. A joint
 * that touches at a point stays as it is.
 *
 * @param contacts The sites or joints of one model.
 * @returns The same contacts in the same order.
 */
export function touching<const T extends readonly Contact[]>(contacts: T): T;
export function touching(contacts: readonly Contact[]): readonly Contact[] {
  return contacts.map((contact): Contact => {
    if (contact.kind === "ball") return contact;
    const surface = contact.surface ?? contactSurface(contact);
    // The link that a joint moves is the frame of its point already.
    if (surface === undefined && "carries" in contact) return contact;
    const holds = contact.holds ?? turning(contact.kind, contact.symmetry);
    return {
      ...contact,
      ...(surface === undefined ? {} : { surface }),
      ...(holds === undefined || contact.surface !== undefined ? {} : { holds }),
    };
  });
}

/** The one direction that a round contact leaves open. */
function turning(
  kind: string,
  symmetry: "round" | "half" | "none" | undefined,
): IAutoMovieDirections | undefined {
  if (symmetry !== "round") return undefined;
  return kind === "surface"
    ? { turnY: { type: "open" } }
    : { turnX: { type: "open" } };
}
