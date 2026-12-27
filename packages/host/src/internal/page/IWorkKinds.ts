/**
 * Work that threads can divide, by its kind. Each takes what its items share
 * and answers one item at a time, without regard to the others. Shared data,
 * items and answers are plain data. Several threads read the same arrays of
 * what is shared, so a kind never writes into them.
 */
export interface IWorkKinds {
  readonly [kind: string]: (shared: never) => (item: never) => unknown;
}
