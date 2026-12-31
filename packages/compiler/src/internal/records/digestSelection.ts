import type { IRead } from "./IRead";
import type { IStore } from "./IStore";
import { digestContent } from "./digestContent";
import type { IMember } from "./inputs/IMember";
import type { ISelection } from "./inputs/ISelection";
import { pathKey } from "./pathKey";

/** Share a nested digest only for the very same immutable declaration and selector. */
export function digestSelection(
  selection: ISelection,
  member: IMember,
  path: IRead["path"],
  item: unknown,
  trial?: IStore["activeTrial"],
): string {
  if (!selection.digests) return digestContent(item, trial);
  let values = selection.digests.get(member);
  if (!values) selection.digests.set(member, (values = new Map()));
  const key = pathKey(path);
  const previous = values.get(key);
  if (previous !== undefined) return previous;
  const digest = digestContent(item, trial);
  values.set(key, digest);
  return digest;
}
