import type {
  IAutoMovieDirections,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { contactSurface } from "./contactSurface";

/**
 * The contacts of a model, each with the `surface` at which it touches and what
 * it `holds`, read from the sizes and the symmetry its author states.
 *
 * What a contact states itself stays as it is. A round body lets the hand turn
 * about its length, and a round face, which has a width or a radius alone, lets it
 * turn about its normal. Every other contact with a surface holds all six
 * directions. A joint is taken at a rectangle, such as a tread, or at a rim whose
 * thickness is its aperture. One that touches at a point stays as it is.
 *
 * @param contacts The sites or joints of one model.
 * @returns The same contacts in the same order.
 */
export function touching<const T extends readonly (Joint | Site)[]>(
  contacts: T,
): T;
export function touching(
  contacts: readonly (Joint | Site)[],
): readonly (Joint | Site)[] {
  return contacts.map((contact): Joint | Site => {
    if (
      ("kind" in contact && contact.kind === "ball") || contact.surface !== undefined
    )
      return contact;
    if (isJoint(contact)) {
      // The link that a joint moves is the frame of its point already.
      const { width, depth, radius, aperture } = contact;
      if (width !== undefined && depth !== undefined)
        return { ...contact, surface: { type: "rectangle", width, depth } };
      return radius === undefined || aperture === undefined
        ? contact
        : { ...contact, surface: { type: "round", radius, thickness: aperture } };
    }
    const holds = contact.holds ?? turning(contact);
    return {
      ...contact,
      ...contactSurface(contact),
      ...(holds === undefined ? {} : { holds }),
    };
  });
}
type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint, string>;

type Site = IAutoMovieModelDeclaration.INode<IAutoMovieModelSite, string>;

/** Whether a contact is itself a joint that moves parts. */
function isJoint(
  contact: Exclude<Joint, { kind: "ball" }> | Site,
): contact is Exclude<Joint, { kind: "ball" }> {
  return "carries" in contact;
}

/** The one direction that a round contact leaves open. */
function turning({
  symmetry,
  width,
  length,
  radius,
}: Site): IAutoMovieDirections | undefined {
  if (symmetry !== "round") return undefined;
  return width !== undefined || (radius !== undefined && length === undefined)
    ? { turnY: { type: "open" } }
    : { turnX: { type: "open" } };
}
