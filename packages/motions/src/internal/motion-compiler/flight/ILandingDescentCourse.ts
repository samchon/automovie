import type { ILandingSettling } from "./ILandingSettling";

/** The one damped system a landing body settles on. */
export interface ILandingDescentCourse {
  /** One over its time constant, per second. */
  readonly rate: number;

  /** Seconds from the touchdown to the lowest point; undefined without one. */
  readonly bottom: number | undefined;

  /** How an offset from rest decays by a second after the touchdown. */
  readonly settle: (t: number) => ILandingSettling;
}
