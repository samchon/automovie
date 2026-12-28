/**
 * Compact transitive root and unrooted-collection identity fingerprint of a record
 * at the forest where it was last verified.
 *
 * Uses per-session integer ids (`0` for absent) instead of object references so
 * invalidated roots and collections remain immediately eligible for GC.
 */
export interface IReadScope {
  /** Distinct root keys and their store-assigned object ids when last verified. */
  readonly roots: readonly (readonly [key: string, id: number])[];

  /** Distinct unrooted collection keys and their store-assigned object ids when last verified. */
  readonly collections: readonly (readonly [key: string, id: number])[];
}
