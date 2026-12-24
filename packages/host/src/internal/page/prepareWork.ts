import type { IWorkKinds } from "./IWorkKinds";

/** Join a kind of work to what its items share. */
export function prepareWork(
  kinds: IWorkKinds,
  kind: string,
  shared: unknown,
): (
  item: unknown,
) => unknown {
  const prepare = kinds[kind] as ((
    shared: unknown,
  ) => (
    item: unknown,
  ) => unknown) | undefined;
  if (prepare === undefined)
    throw new Error(`No thread knows the work ${kind}.`);
  return prepare(shared);
}
