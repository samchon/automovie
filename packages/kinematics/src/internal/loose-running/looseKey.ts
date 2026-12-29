import type { ITimed } from "../leg-solving/ITimed";
import { compareTexts } from "../staging-reporting/compareTexts";
import type { ILooseRequest } from "./ILooseRequest";

/** Name what moves by itself in a request, the same in every reading of the staging. */
export function looseKey(
  { bodies }: Pick<ITimed["staging"], "bodies">,
  { members }: Pick<ILooseRequest, "members">,
): string {
  const names = new Set<string>();
  for (const { part: { body, loose } } of members) names.add(JSON.stringify([bodies[body]!.id, loose]));
  return JSON.stringify([...names].sort(compareTexts));
}
