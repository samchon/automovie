/** Shared drag integration settings with no dependency on the trajectory reader. */
export const PROJECTILE_DRAG_INTEGRATION = {
  /** Allowed accumulated integration error per second, in metres. */
  tolerance: 1e-4,
  /** The number of integration steps retained in one chunk. */
  chunk: 1024,
} as const;
