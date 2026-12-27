import type { INameUses } from "./INameUses";

/**
 * Select the public names that no text uses.
 *
 * A member such as `Owner.member` is used where it is taken from its owner by a dot,
 * and may be used where the owner stands whole, as in a destructuring or behind another
 * name, and the member's word stands too. Such a name is not listed, so every name on
 * the list is without a use and a name that is not on it may still be.
 *
 * @param names The public names, each with its owners before it.
 * @param uses What the texts outside the package say.
 */
export function selectUnusedNames(
  names: readonly string[],
  { words, whole, members }: INameUses<Pick<Set<string>, "has">>,
): string[] {
  return names.filter((name: string): boolean => {
    const path: string[] = name.split(".");
    const own: string = path[path.length - 1]!;
    if (path.length === 1) return !words.has(own);
    const owner: string = path[path.length - 2]!;
    return !members.has(`${owner}.${own}`) && !(whole.has(owner) && words.has(own));
  });
}
