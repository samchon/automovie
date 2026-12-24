import type { IWayPart } from "./IWayPart";

/** The place of a way over its parameter, with what its points and legs tell of it. */
export interface IWayShape {
  readonly place: IWayPart;

  /** Parameter of each declared point. */
  readonly passes: readonly number[];

  /** Parameters at which it rests. */
  readonly corners: readonly number[];

  /** Greatest distance from a declared point. */
  readonly farthest: number;

  /** Whether it goes backward at a parameter. */
  readonly backward: (at: number) => boolean;
}
