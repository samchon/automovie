import type { ArchetypeReading } from "./ArchetypeReading";

/**
 * One fact about a model: a measurement and where it must lie.
 *
 * At least one of `equals`, `least` and `most` is stated. The clear gap between
 * two crib slats is `{ name: "a head cannot pass", read: { type: "gap", from:
 * ["slat-1"], to: ["slat-2"] }, most: 0.0603 }`.
 */
export interface IArchetypePromise {
  /** The fact in words, which a finding repeats. */
  name: string;

  /** What is measured on the model. */
  read: ArchetypeReading;

  /** The value it must have, within `within`. */
  equals?: IArchetypePromise.Bound;

  /** The least it may be. */
  least?: IArchetypePromise.Bound;

  /** The most it may be. */
  most?: IArchetypePromise.Bound;

  /**
   * Largest allowed distance from `equals`, in the measurement's unit. Take it
   * from the source's own rounding or from the test the promise came from.
   *
   * @default 1e-9
   */
  within?: number;
}

/** What a measurement is compared with. */
export namespace IArchetypePromise {
  /** A number, or another measurement of the same model. */
  export type Bound = number | IMeasured;

  /**
   * Another measurement: a leaning ladder's foot stands `{ read: length, times:
   * 0.25 }` out.
   */
  export interface IMeasured {
    /** What is measured. */
    read: ArchetypeReading;

    /**
     * The share of it.
     *
     * @default 1
     */
    times?: number;
  }
}
