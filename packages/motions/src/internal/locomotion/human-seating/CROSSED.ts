import type { CROSSEDEntryItem } from "./CROSSEDEntryItem";

/**
 * Where the crossed left foot sets down, by shares of the feet's rest
 * spacing: `ahead` of the right ankle, `over` across it, and the `lift` of
 * its swing (provisional).
 */
export const CROSSED: Readonly<Record<CROSSEDEntryItem, number>> = {
  ahead: 0.6,
  over: 0.4,
  lift: 0.3,
};
