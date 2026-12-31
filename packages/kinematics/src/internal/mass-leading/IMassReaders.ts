import type { IMassReader } from "./IMassReader";

/**
 * Gives a reader of any bodies and their common mass.
 *
 * One that offers `moved` or `turned` calculates only that part of the answer there. Without them the whole answer serves.
 */
export interface IMassReaders {
  (bodies: Iterable<number>): IMassReader;

  /** Reads the common mass and how it moves, without the inertia of the bodies. */
  readonly moved?: (bodies: Iterable<number>) => IMassReader<IMassReader.IMoved>;

  /** Reads the inertia of the bodies, without the movement of their common mass. */
  readonly turned?: (bodies: Iterable<number>) => IMassReader<IMassReader.ITurned>;
}
