/** What a production sets under `automovie` in its `package.json`. */
export interface IProductionSettings {
  /** Glob patterns, from the production's root, of the files that hold tests. */
  tests?: unknown;

  /** The folders and modules `readProductionLayout` describes. */
  layout?: unknown;

  /** The deliveries `readDeliveryProfile` describes, by name. */
  deliveries?: unknown;

  /** The limit of the archive cache `readPageArchiveLimit` describes. */
  archives?: unknown;

  /** The limit of the frames kept for a later render, in the form of `archives`. */
  checkpoints?: unknown;
}
