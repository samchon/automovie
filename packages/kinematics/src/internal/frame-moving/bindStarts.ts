import type { IPasses } from "../leg-solving/IPasses";
import { placeStarts } from "./placeStarts";

/**
 * Let whoever asks where the bodies of one staging begin again have the same answer.
 *
 * It hangs on the staging alone. Only that of the staging that was asked last is kept, because the
 * questions about one follow each other.
 */
export function bindStarts(
  { sweepTree, placeFrames }: Pick<IPasses, "sweepTree" | "placeFrames">,
): Required<Pick<IPasses, "startsOf">> {
  let known: { readonly staging: object; readonly starts: ReturnType<typeof placeStarts> } | null = null;
  return {
    startsOf: (staging) => {
      if (known?.staging !== staging)
        known = { staging, starts: placeStarts({ passes: { sweepTree, placeFrames }, staging }) };
      return known.starts;
    },
  };
}
