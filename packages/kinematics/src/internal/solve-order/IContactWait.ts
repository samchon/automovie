/** Who waits for whom while the second of one contact is still to be found. */
export interface IContactWait {
  /** Second at which the bodies that go there leave. */
  readonly from: number;

  /** Last second at which they can arrive. */
  readonly to: number;

  /** Each body that goes there with one that it goes to, by number of the first one. */
  readonly goers: readonly { readonly reader: number; readonly body: number }[];

  /** Bodies that something behind the contact changes, with its provisional second. */
  readonly behind: readonly { readonly body: number; readonly second: number }[];
}
