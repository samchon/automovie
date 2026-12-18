import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import { findModelLink } from "./bends/findModelLink";
import { placeModelAnchor } from "./placeModelAnchor";
import { readModelPart } from "./readModelPart";

/**
 * The joint that carries the part an anchor stands on, or `null` for the model's
 * root. On a bar that bends, it is the hinge of the link the anchor lies on.
 *
 * @param self The joint whose own anchor it is, or `null`.
 * @param trail The joints and sites the anchor is reached through.
 * @throws {Error} If the joint carries that part itself, so that what it rides
 *   must be stated.
 */
export function hostModelAnchor(
  context: IModelContext,
  contacts: Pick<
    IModelContacts,
    "carriers" | "groups" | "hosts" | "siteHosts"
  >,
  at: IAutoMovieModelAnchor,
  self: string | null,
  trail: readonly string[] = [],
): string | null {
  const { carriers, groups, hosts, siteHosts } = contacts;
  let carrier: string | null | undefined;
  if (at.part !== null)
    carrier =
      groups.get(at.part) ??
      carriers.get(
        readModelPart(context, at.part).ids[
          findModelLink(context, at.part, () =>
            placeModelAnchor(context, at),
          ) ?? 0
        ]!,
      );
  else if (at.contact !== undefined && !trail.includes(at.contact)) {
    const own: IAutoMovieModelJoint | IAutoMovieModelSite | undefined =
      context.contacts.get(at.contact);
    if (own === undefined)
      carrier = (siteHosts.has(at.contact) ? siteHosts : hosts).get(at.contact);
    else
      carrier =
        own.rides === undefined
          ? hostModelAnchor(context, contacts, own.at, own.id, [
              ...trail,
              at.contact,
            ])
          : own.rides;
  }
  if (carrier === undefined) return null;
  if (carrier !== null && carrier === self)
    throw new Error(
      `"${self}" stands on ${at.part === null ? `"${at.contact}"` : `"${at.part}"`}, which it carries itself, so state the joint it rides, or null for the model's root`,
    );
  return carrier;
}
