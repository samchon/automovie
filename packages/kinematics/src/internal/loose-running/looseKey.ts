import type { ITimed } from "../leg-solving/ITimed";
import { compareTexts } from "../staging-reporting/compareTexts";
import type { ILooseRequest } from "./ILooseRequest";

/** Name what moves by itself in a request, the same in every reading of the staging. */
export function looseKey(
  { bodies }: Pick<ITimed["staging"], "bodies">,
  { members }: Pick<ILooseRequest, "members">,
): string {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const { part: { body, loose } } of members) {
    const id: string = bodies[body]!.id;
    const item: string = `${id.length}:${id}:${loose === null ? "null" : loose}`;
    if (seen.has(item)) continue;
    seen.add(item);
    parts.push(item);
  }
  parts.sort(compareTexts);
  let key: string = `${parts.length}`;
  for (let i: number = 0; i < parts.length; ++i) {
    const part: string = parts[i]!;
    key += `|${part.length}:${part}`;
  }
  return key;
}
