import { HUMAN_EYE_POCKET_OWNERS } from "./HUMAN_EYE_POCKET_OWNERS";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_NAIL_OWNERS } from "./HUMAN_NAIL_OWNERS";

/**
 * Tell which vertices of a skin do not take their weights from the bones around them.
 *
 * The mouth's lining lies on the head until its two jaws divide it
 * (`splitHumanMouthLining`). The wall behind the lids lines a hollow of the skull and moves
 * with the eyeball in it. A nail does not bend, and the ligaments of its bed hold it to
 * one bone, so each is a rigid plate. Everything else bends.
 *
 * @param input The skin's owners and the slot of the head.
 * @returns The slot that a vertex follows alone, by vertex, and per vertex the number of its
 *   plate, or -1.
 */
export function holdHumanSkinRows({ owners, coordinates, head }: {
  readonly owners: readonly string[];
  /** `[owner, station, phase]` per vertex. */
  readonly coordinates: ArrayLike<number>;
  readonly head: number;
}): { held: ReadonlyMap<number, number>; plates: Int32Array } {
  const hollow: readonly boolean[] = owners.map((owner) =>
    HUMAN_MOUTH_LINING_OWNERS.has(owner) || HUMAN_EYE_POCKET_OWNERS.has(owner),
  );
  const nail: readonly boolean[] = owners.map((owner) =>
    HUMAN_NAIL_OWNERS.has(owner),
  );
  const held: Map<number, number> = new Map();
  const plates: Int32Array = new Int32Array(coordinates.length / 3).fill(-1);
  for (let v: number = 0; v < plates.length; ++v) {
    const owner: number = coordinates[3 * v]!;
    if (hollow[owner]) held.set(v, head);
    if (nail[owner]) plates[v] = owner;
  }
  return { held, plates };
}
