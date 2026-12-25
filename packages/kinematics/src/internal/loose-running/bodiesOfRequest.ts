import type { ILooseRequest } from "./ILooseRequest";

/** Numbers of the bodies that move in a request or lead it, each once and rising. */
export function bodiesOfRequest(
  { members, leaders }: Pick<ILooseRequest, "members" | "leaders">,
): Int32Array {
  return Int32Array.from(new Set([...members.map(({ part }) => part.body), ...leaders])).sort();
}
