import type { ICordCourse } from "./ICordCourse";

/** Equivalent radius and optional flat-band anisotropy of a bar cross section. */
export interface ICordSection {
  /** Radius of a round cord of the same cross section, metres. */
  readonly radius: number;

  /** Flat-side orientation and stiffness ratio, or `null` when nearly isotropic. */
  readonly flat: ICordCourse.ISide | null;
}
