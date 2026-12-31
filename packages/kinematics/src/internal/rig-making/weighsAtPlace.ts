import type { IModelSource } from "./IModelSource";
import { partPlace } from "./partPlace";

/** Whether a part that lies on limp matter stays stiff and weighs at its place. Otherwise its weight is spread over the whole. */
export function weighsAtPlace(
  source: Pick<IModelSource, "features" | "moments" | "solids">,
  part: string,
): boolean {
  return (source.solids[part] ?? []).length > 0 && partPlace(source, part) !== null;
}
