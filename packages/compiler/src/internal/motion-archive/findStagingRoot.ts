import type { IPlace } from "../records/IPlace";
import type { IMember } from "../records/inputs/IMember";
import type { IRoot } from "../records/inputs/IRoot";
import { collectionKey } from "../records/inputs/collectionKey";
import { rootKey } from "../records/inputs/rootKey";
import type { ICompilationInput } from "./ICompilationInput";

/** Find a staging in what a request sees, with the submitted declaration that holds it and its places. */
export function findStagingRoot(
  { forest }: IPlace,
  { id, scope }: Pick<ICompilationInput, "id" | "scope">,
): { readonly member: IMember; readonly root: IRoot } | undefined {
  const member: IMember | undefined = forest.collections
    .get(collectionKey("staging", scope))
    ?.members.get(id);
  const root: IRoot | undefined = member &&
    forest.roots.get(rootKey(forest.kinds, member.scope[0] ?? member));
  return member && root && { member, root };
}
