/** Prepare a group once and answer each item independently. */
export interface IWorkKinds {
  readonly [kind: string]: (shared: never) => (item: never) => unknown;
}
