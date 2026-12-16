/** One admitted input record and its private immutable results. */
export interface IArchetypeBinding<I, O> {
  readonly inputs: Readonly<I>;
  readonly owner: symbol;
  readonly slots: ReadonlyMap<keyof O, O[keyof O]>;
  read<K extends keyof O>(key: K): O[K];
  /** Stage new requests without extending an already accepted generation. */
  fork(): IArchetypeBinding<I, O>;
}
