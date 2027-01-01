import type { IModelTree } from "./IModelTree";

/** The id of the site that a contact of a model becomes. A link keeps a name that both have. */
export function siteId(tree: IModelTree, contact: string): string {
  return tree.sitesByName?.get(contact) ?? (tree.frames.has(contact) ? `${contact}#contact` : contact);
}
