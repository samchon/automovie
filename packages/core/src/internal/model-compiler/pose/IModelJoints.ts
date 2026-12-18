import type { Reader } from "./Reader";

/** A compiled model's joints, ready to be set. */
export interface IModelJoints {
  /** The place of each joint's link. */
  readonly links: ReadonlyMap<string, number>;

  /** The joint that carries each part. */
  readonly carriers: ReadonlyMap<string, string>;

  /** Places every link. */
  readonly read: Reader;

  /** Prepares the placing of some links and those that carry them. */
  readonly demand: (links: readonly number[]) => Reader;

  /** Every joint's value at an admitted state. */
  readonly travels: (
    state: Readonly<Partial<Record<string, number>>>,
  ) => ReadonlyMap<string, number>;
}
