/** One way to call a public part, which varies at most one input of the call that it starts from. */
export interface IPartChoice {
  /** Its inputs as `<input>=<value>`, or `default` for a call without any. */
  readonly name: string;

  /** What the call states. */
  readonly input: Readonly<Record<string, string | number | boolean>>;

  /** The input that it varies and the name of the choice without it. Absent for a start. */
  readonly varies?: { readonly axis: string; readonly from: string };
}
