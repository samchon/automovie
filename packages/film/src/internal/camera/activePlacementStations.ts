import type { IBinding } from "../binding/IBinding";
import { placementKeys } from "./placementKeys";
import { prepareKeyTrack } from "./prepareKeyTrack";

type IPlacement = IBinding["shot"]["placement"];
type IStation = Exclude<IPlacement, { type: "move" | "keys" }>;

/**
 * Return ONLY the placement stations needed over `interval` (#8565 AST-UT-09).
 *
 * Mirrors `preparePlacement`'s interval gate so held shots and trimmed reads
 * never resolve `environment.anchor` for outer keys outside the read interval.
 * Invalid key tracks fall back to the first key, matching `preparePlacement`.
 */
export function activePlacementStations(
  placement: IPlacement,
  origin: number,
  interval: readonly [number, number],
): readonly IStation[] {
  if (placement.type !== "move" && placement.type !== "keys") {
    return [placement];
  }
  const keys = placementKeys(placement, origin);
  const track = prepareKeyTrack(keys);
  if (!track || keys.some(({ declared }): boolean => declared < 0)) {
    return keys[0] ? [keys[0].goal] : [];
  }
  const out: IStation[] = [];
  for (let i: number = 0; i < keys.length; ++i) {
    const needed: boolean =
      (i === keys.length - 1 || interval[0] < keys[i + 1]!.seconds) &&
      (i === 0 || interval[1] > keys[i - 1]!.seconds);
    if (needed) out.push(keys[i]!.goal);
  }
  return out;
}
