import type { ILooseRequest } from "./ILooseRequest";

/** Numbers of the bodies that move in a request or lead it, each once and rising. */
export function bodiesOfRequest(
  { members, leaders }: Pick<ILooseRequest, "members" | "leaders">,
): Int32Array {
  const bodies = new Set<number>(leaders);
  for (const { part } of members) bodies.add(part.body);
  return Int32Array.from(bodies).sort();
}
