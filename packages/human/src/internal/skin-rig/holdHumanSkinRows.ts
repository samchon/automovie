import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { humanNailOwner } from "./humanNailOwner";
import { pickHumanSurfaceOwners } from "./pickHumanSurfaceOwners";

const NAILS: ReadonlySet<string> = new Set([...pickHumanSurfaceOwners(({ region }) =>
  region === "hand" || region === "foot")].map(humanNailOwner));

/**
 * Tell which vertices of a skin do not take their weights from the bones around them.
 *
 * The mouth's lining lies on the head until its two jaws divide it
 * (`splitHumanMouthLining`). A nail does not bend, and the ligaments of its bed hold it to
 * one bone, so each is a rigid plate. Everything else bends.
 *
 * @param input The skin's owners and seams, and the slot of the head. One copy at a seam
 *   position decides for all of them.
 * @returns The slot that a vertex follows alone, by the first vertex of its seam position,
 *   and per vertex the number of its plate, or -1.
 */
export function holdHumanSkinRows({ owners, coordinates, coincident, head }: {
  readonly owners: readonly string[];
  /** `[owner, station, phase]` per vertex. */
  readonly coordinates: ArrayLike<number>;
  readonly coincident: Int32Array;
  readonly head: number;
}): { held: ReadonlyMap<number, number>; plates: Int32Array } {
  const lining: readonly boolean[] = owners.map((owner) =>
    HUMAN_MOUTH_LINING_OWNERS.has(owner),
  );
  const nail: readonly boolean[] = owners.map((owner) => NAILS.has(owner));
  const held: Map<number, number> = new Map();
  const plates: Int32Array = new Int32Array(coincident.length).fill(-1);
  coincident.forEach((first, v): void => {
    const owner: number = coordinates[3 * v]!;
    if (lining[owner]) held.set(first, head);
    if (nail[owner]) plates[first] = owner;
  });
  return { held, plates: plates.map((_, v) => plates[coincident[v]!]!) };
}
