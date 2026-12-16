/*
 * A body point's roll along a trajectory: the path length a wheel at a fixed
 * place on the body covers, as a pure function of film seconds.
 *
 * A signed roll is positive rolling forward: the trajectory's progress plus the
 * integral of `sign · speed · (factor(state) − 1)`, where `factor` is the
 * wheel's signed advance per metre in the direction of travel (1 on a straight) and
 * `sign` is −1 on a reversed stretch. An unsigned roll is the total path
 * length covered, the trajectory's distance plus the integral of
 * `speed · (abs(factor(state)) − 1)`. It never decreases, so it is the clock a
 * published cycle turns on. Each knot interval of the trajectory is smooth, so it
 * is cut into `PIECES` and each piece is integrated by the fixed 5-point
 * Gauss–Legendre rule (Abramowitz and Stegun, Handbook of Mathematical
 * Functions, 1964, table 25.4); the totals before each piece are prefix sums,
 * so a read costs one partial piece. A point whose factor is 1 throughout, such
 * as any wheel on a straight, rolls exactly the trajectory's progress or distance,
 * with no quadrature error.
 */
/** The trajectory fields that determine a wheel's quadrature integrand. */
export interface IVehicleRollGridInput {
  readonly distance: number;
  readonly curvature: number;
  readonly grade: number;
  readonly reverse: boolean;
  readonly speed: number;
}
