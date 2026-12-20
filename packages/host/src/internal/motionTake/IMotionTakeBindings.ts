/** Explicit providers and the source structures that can refer to them. */
export interface IMotionTakeBindings {
  readonly bindings: readonly {
    readonly id: string;
    readonly value: unknown;
  }[];
  readonly branch?: unknown;
  readonly declarations: unknown;
}
