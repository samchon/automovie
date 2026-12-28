import type { IRecord } from "./IRecord";

/**
 * Compact transitive member, collection, and child-record identity fingerprint of a
 * record at the forest where it was last verified.
 *
 * Uses per-session integer ids (`0` for absent) for members and collections so
 * invalidated declarations remain immediately eligible for GC, and pins child record
 * `(version, serial)` pairs (already strongly referenced by `IRecord.edges`) so an
 * absent-dependency add-run-remove cycle or child replacement never skips re-verification.
 */
export interface IReadScope {
  /** Distinct `(collection, id)` member lookups and their store-assigned object ids when last verified. */
  readonly members: readonly (readonly [
    collection: string,
    id: string,
    idToken: number,
  ])[];

  /** Distinct collection index lookups and their store-assigned object ids when last verified. */
  readonly collections: readonly (readonly [
    collection: string,
    idToken: number,
  ])[];

  /** Transitive non-invariant child records and their `(version, serial, trace)` when last verified. */
  readonly children: readonly (readonly [
    record: IRecord,
    version: string,
    serial: number,
    trace: number,
  ])[];
}
