/** Explicit providers and the source structures that can refer to them. */
export interface IMotionTakeBindings {
  readonly bindings: readonly {
    readonly id: string;
    readonly value: unknown;
  }[];
  readonly human: Readonly<
    Record<
      string,
      { readonly performers: readonly { readonly body: unknown }[] }
    >
  >;
  readonly branch?: { readonly suffix: unknown };
}
