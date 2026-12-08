import { IAutoMovieSemanticMask } from "@automovie/interface";

import { exactSemanticMaskKeys } from "./exactSemanticMaskKeys";

/*
 * Refuse unknown or missing fields before canonical projection can erase them.
 */
export function verifySemanticMaskSchema(mask: IAutoMovieSemanticMask): void {
  exactSemanticMaskKeys(
    mask,
    ["version", "protocol", "background", "entries", "unaddressed", "digest"],
    "mask",
  );
  for (const [index, entry] of mask.entries.entries()) {
    exactSemanticMaskKeys(
      entry,
      ["id", "kind", "label", "color", "owner", "nodes", "slot"],
      `entry ${index}`,
    );
    if (entry.slot !== null)
      exactSemanticMaskKeys(
        entry.slot,
        ["instanceSet", "index"],
        `entry ${index} slot`,
      );
  }
  for (const [index, gap] of mask.unaddressed.entries())
    exactSemanticMaskKeys(
      gap,
      ["instanceSet", "slots", "reason", "remedy"],
      `gap ${index}`,
    );
}
