import type { IPartMechanism } from "./IPartMechanism";
import type { PartMeasure } from "./PartMeasure";

/**
 * A catch that holds a joint at its 0 until something lets it go, as the latch of a door does.
 *
 * It takes at 0 alone, so what stands open moves freely and is held again once it is shut.
 *
 * @param shut The joint that is held.
 * @param by The joint or channel that lets it go, 0 while the catch holds.
 * @param freed The last value of that one at which the catch still holds.
 */
export function catching(shut: string, by: string, freed: PartMeasure = 0): NonNullable<IPartMechanism["couplings"]>[number] {
  return {
    type: "sum",
    id: `${shut}Catch`,
    terms: [{ coordinate: { of: shut }, factor: 1 }],
    range: { least: 0, most: 0 },
    while: [
      { coordinate: { of: shut }, range: { least: 0, most: 0 } },
      { coordinate: { of: by }, range: { least: 0, most: freed } },
    ],
  };
}
