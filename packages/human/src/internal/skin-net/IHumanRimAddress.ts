/** A shared commissure has two addresses. Neither is a mirror constraint. */
export interface IHumanRimAddress {
  readonly name: string;
  readonly wall: "upper" | "lower";
  /** Directed physical endpoints on this and the opposing wall. */
  readonly edge: readonly [number, number];
  readonly opposite: readonly [number, number];
  readonly fraction: number;
}
