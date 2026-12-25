import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { modelPartName } from "./modelPartName";

/** Whether a joint moves the part an anchor names, itself or through the joints that ride it. */
export function jointMoves(
  id: string, part: IAutoMovieModelAnchor["part"], owners: ReadonlyMap<string, string>,
  carrier: (joint: string) => string | null | undefined,
): boolean {
  const name = modelPartName(part);
  const seen: Set<string> = new Set();
  let joint: string | null | undefined = name === null
    ? null
    : owners.get(name);
  while (joint && !seen.has(joint)) {
    if (joint === id) return true;
    seen.add(joint);
    joint = carrier(joint);
  }
  return false;
}
