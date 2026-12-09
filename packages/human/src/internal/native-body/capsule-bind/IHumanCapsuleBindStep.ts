/**
 * Parameters of one `C^2` quintic smoothstep transition mapping a scalar
 * geometric measure `x` onto `[0, 1]`.
 *
 * Mathematical basis:
 * - `u = clamp((x - at) / half, -1, 1)` maps `[at - half, at + half]` onto
 *   `[-1, 1]`, evaluated by the normalized quintic smoothstep `S(u)` with
 *   `S(-1) = 0`, `S(0) = 0.5`, `S(1) = 1`, and vanishing first and second
 *   derivatives at both endpoints.
 * - Requires strictly positive `half > 0`.
 */
export interface IHumanCapsuleBindStep {
  /** Midpoint value of `x` where the transition share equals `0.5`. */
  readonly at: number;
  /** Strictly positive half-width over which the share rises from `0` to `1`. */
  readonly half: number;
}
