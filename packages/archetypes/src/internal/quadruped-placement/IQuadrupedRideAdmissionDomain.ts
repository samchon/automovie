import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";

/*
 * Admission of a quadruped ride's requested gaits and speeds before any stride
 * is planned.
 */
/**
 * One gait's declared speed domain for the ride's animal.
 */
export interface IQuadrupedRideAdmissionDomain {
  /**
   * The gait.
   */
  gait: AutoMovieArchetypeQuadrupedGait.Gait;
  /**
   * Least declared speed, metres per second.
   */
  minimum: number;
  /**
   * Greatest declared speed, metres per second.
   */
  maximum: number;
}
