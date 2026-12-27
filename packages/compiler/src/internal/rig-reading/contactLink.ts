import type { IAutoMovieModelPlace } from "@automovie/interface";

import type { IModelTree } from "./IModelTree";

/**
 * The link on which a contact of a model stands.
 *
 * A contact that is a joint itself stands on the link that the joint moves, any other one
 * on the link that carries it. Joints and sites of a model share one set of names, so the
 * contact with the id of a joint is that joint.
 */
export function contactLink(
  contact: IAutoMovieModelPlace,
  joints: ReadonlySet<string>,
  tree: IModelTree,
): string {
  if (joints.has(contact.id)) return contact.id;
  return contact.rides !== undefined && tree.frames.has(contact.rides)
    ? contact.rides
    : tree.root;
}
