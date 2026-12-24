/**
 * Work that threads can divide, by its kind. Each takes what its items share
 * and answers one item at a time, without regard to the others. Shared data,
 * items and answers are plain data.
 */
export interface IWorkKinds {
  readonly [kind: string]: (shared: never) => (item: never) => unknown;
}
