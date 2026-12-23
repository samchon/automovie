import type { ISectionPlace } from "./ISectionPlace";

/** Places of every section between two neighbouring stations of a loft. */
export interface ISectionSpan {
  /** Four Bernstein controls of the place over the span's phase. */
  controls: [ISectionPlace, ISectionPlace, ISectionPlace, ISectionPlace];

  /** Place at a phase in `[0, 1]`, exact at both ends. */
  place: (phase: number) => ISectionPlace;

  /** Derivative of the place by the phase. */
  rate: (phase: number) => ISectionPlace;

  /** Largest factor by which a control's axes lengthen a section vector. */
  stretch: number;

  /** Bounds on the first and second derivatives of the place by the phase. */
  bend: {
    /** Second derivative of the origin, metres. */
    origin: number;

    /** First derivative of the axes, applied to a section unit vector. */
    turn: number;

    /** Second derivative of the axes, applied to a section unit vector. */
    turning: number;
  };
}
