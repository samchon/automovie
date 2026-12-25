import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "./ILooseRequest";

/** Name what moves by itself in a request, the same in every reading of the staging. */
export function looseKey(
  { bodies }: Pick<ITimed["staging"], "bodies">,
  { members }: Pick<ILooseRequest, "members">,
): string {
  const names: readonly string[] = members.map(({ part: { body, loose } }) =>
    JSON.stringify([bodies[body]!.id, loose]),
  );
  return JSON.stringify([...new Set(names)].sort((a, b) => (a < b ? -1 : 1)));
}
