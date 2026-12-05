import type { IContactPoint } from "./IContactPoint";

/** The height of an admitted contact, or null for an absent or swinging foot. */
export type ReadContactHeight = (bones: readonly (IContactPoint | undefined)[]) =>
  number | null;
