import type { IPartModelKey } from "./IPartModelKey";

/** Root selections share one identity. Only an owner's kind and name select a nested declaration. */
export function partKey(id: string, scope: IPartModelKey["scope"]): IPartModelKey {
  return scope?.length ? { id, scope: scope.map(({ type, id }) => ({ type, id })) } : { id };
}
