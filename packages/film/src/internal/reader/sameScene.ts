import type { IShotReader } from "./IShotReader";

/** Whether two plays show one scene of one owner. */
export function sameScene(
  { binding: { scene: a } }: Pick<IShotReader, "binding">,
  { binding: { scene: b } }: Pick<IShotReader, "binding">,
): boolean {
  return a.id === b.id && a.scope?.length === b.scope?.length &&
    (a.scope ?? []).every(({ id, type }, i): boolean =>
      id === b.scope?.[i]?.id && type === b.scope[i].type);
}
