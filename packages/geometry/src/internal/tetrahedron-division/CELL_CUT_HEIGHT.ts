/** The heights that are kept for each point: over the surface, over the edge at the end and at the begin of the step, and over the way of each of its ends. */
export const CELL_CUT_HEIGHT = {
  Surface: 0,
  End: 1,
  Begin: 2,
  First: 3,
  Second: 4,
} as const;
