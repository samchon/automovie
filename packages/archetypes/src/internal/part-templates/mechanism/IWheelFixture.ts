import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";

/** One wheel on its own axle. */
export interface IWheelFixture {
  /** Its name, which its spin takes. */
  readonly name: string;

  /** The member that carries its axle. Absent, `body`. */
  readonly on?: string;

  /** Its middle. */
  readonly centre: PartPoint;

  readonly radius: PartMeasure;
  readonly width: PartMeasure;

  /** Mass of the wheel with its tyre, kilograms. */
  readonly kg: number;

  /** Wooden spokes between a hub and a rim. Absent, a disc. */
  readonly spokes?: 4 | 6 | 8;

  /** What touches the ground. Absent, rubber. */
  readonly material?: string;

  /** What turns it. Absent, it is free. */
  readonly drive?: "independent" | "follower" | "passive";
}
