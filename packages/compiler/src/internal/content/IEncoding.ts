export interface IEncoding {
  readonly bytes: Uint8Array;
  readonly owners: ReadonlyMap<object, number>;
  readonly overhead: number;
  readonly unordered: boolean;
  readonly shared: boolean;
  readonly interns?: readonly object[];
}
