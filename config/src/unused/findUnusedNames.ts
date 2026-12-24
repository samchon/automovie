import { reportUnusedNames } from "../internal/reachability/reportUnusedNames.ts";

/**
 * Lists the public functions, constants and classes of the named packages, or of all of
 * them, that no other package, repository test, website page or scaffold file uses.
 *
 *   pnpm unused:names [package...]
 *
 * It deletes nothing and fails nothing. A name on the list needs a scene or a test that
 * shows its use, or goes. A name counts as used where its word and its whole namespace
 * stand anywhere outside, so a name that is not listed may still have no use.
 */
export function findUnusedNames(args: readonly string[]): void {
  reportUnusedNames(args);
}
