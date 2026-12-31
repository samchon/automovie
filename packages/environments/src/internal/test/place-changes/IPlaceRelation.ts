import type { IPlaceReading } from "./IPlaceReading";

/** Something that a place promises about its members, wherever it stands. */
export interface IPlaceRelation {
  /** The kind of relation and what it joins, with which a report opens. */
  readonly name: string;

  /** Measure it in a compiled place, or `null` where a member is missing. */
  readonly read: (place: IPlaceReading) => readonly IPlaceRelation.IMeasure[] | null;
}
export namespace IPlaceRelation {
  /** One number of a relation. */
  export interface IMeasure {
    /** The number, in metres to the `power`. */
    readonly value: number;

    /** How it grows with the place: 0 for a direction or a count, 1 for a length, 2 for an area. */
    readonly power: 0 | 1 | 2;
  }
}
