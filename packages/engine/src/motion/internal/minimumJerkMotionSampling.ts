import type { IAutoMovieMinimumJerk } from "@automovie/interface";

/*
 * Private minimum-jerk evaluations used by the Motion Sampling owner.
 */
export namespace minimumJerkMotionSampling {
  /*
   * The minimum-jerk normalized profile and its first two derivatives: the share
   * of a point-to-point movement completed at normalized time `u`.
   *
   * Flash and Hogan (1985, J. Neurosci. 5:1688) showed that unconstrained
   * point-to-point arm movements follow the trajectory minimizing integrated
   * squared jerk, which for rest-to-rest motion is the quintic `s(u) = 10 u^3 -
   * 15 u^4 + 6 u^5`: zero velocity and acceleration at both ends and a
   * bell-shaped speed profile peaking at `u = 0.5` with 1.875 times the mean
   * speed. Outside `[0, 1]` the profile holds its end value with zero
   * derivatives, so a sum of units can be evaluated at any time.
   *
   * Derivatives are with respect to `u`; divide the first by the duration and the
   * second by its square for seconds. share reads only the displacement fraction
   * and rate only the first derivative, with identical admission, endpoint
   * clipping and the selected polynomial arithmetic, without the unused fields or
   * a profile record. The position uses `s(u) = 1 - s(1 - u)` above one half to
   * keep the share in [0, 1] even at representable times immediately before the
   * endpoint.
   * Parameter u: Normalized time; outside [0, 1] the profile holds an end.
   * Returns: The share `s`, its rate `ds` and its acceleration `dds`.
   */
  export function profile(u: number): IAutoMovieMinimumJerk.IProfile {
    return evaluate(u, "profile") as IAutoMovieMinimumJerk.IProfile;
  }

  /*
   * The same normalized displacement fraction s, without derivative work or a
   * profile record. A time outside [0,1] holds the corresponding endpoint.
   */
  export function share(u: number): number {
    return evaluate(u, "share") as number;
  }
  /*
   * The first derivative ds with respect to normalized time, without the
   * displacement, second derivative or profile record. Times outside [0,1]
   * return literal zero.
   */
  export function rate(u: number): number {
    return evaluate(u, "rate") as number;
  }

  /*
   * The normalized time at which the profile has covered a share of its travel,
   * the inverse of `share`: 0 for a share of none or less, 1 for the whole
   * travel or more, and otherwise the time `share` reaches it at, to 2^-48 of
   * the unit. The quintic is strictly increasing on [0, 1] with the known
   * derivative `rate`, so a safeguarded Newton iteration finds it: a Newton
   * step that leaves the bracket the signs keep is replaced by its midpoint,
   * as ruckig's `shrink_interval` does (ruckig
   * 14c9814ff00e683daa3877028b422411d2264653, `include/ruckig/roots.hpp`,
   * lines 337-390, MIT). About five reads replace forty-eight halvings.
   */
  export function time(travel: number): number {
    if (travel <= 0) return 0;
    if (travel >= 1) return 1;
    let low: number = 0;
    let high: number = 1;
    let u: number = travel;
    for (let i: number = 0; i < 64; ++i) {
      const miss: number = share(u) - travel;
      if (miss === 0) return u;
      if (miss < 0) low = u;
      else high = u;
      const slope: number = rate(u);
      let next: number = slope > 0 ? u - miss / slope : NaN;
      if (!(next > low && next < high)) next = (low + high) / 2;
      if (Math.abs(next - u) <= 2 ** -48 || high - low <= 2 ** -48)
        return next;
      u = next;
    }
    return u;
  }

  /*
   * The share's quadratic factor `10 - 15 u + 6 u^2`. The default rounds
   * `(6 u) u` like the archetype track profile it replaced; evaluate passes
   * `6 (t t)` from its own square, so each former owner keeps its exact bits.
   */
  export function remainder(u: number, quadratic: number = 6 * u * u): number {
    return 10 - 15 * u + quadratic;
  }

  /*
   * Actual output demands selected only by this module's public reads.
   */
  type IDemand = "profile" | "share" | "rate";

  type IReading = IAutoMovieMinimumJerk.IProfile | number;

  /*
   * One admission/clipping/polynomial owner, evaluating only demanded fields.
   */
  function evaluate(u: number, demand: IDemand): IReading {
    if (u <= 0) return demand === "profile" ? { s: 0, ds: 0, dds: 0 } : 0;
    if (u >= 1)
      return demand === "profile"
        ? { s: 1, ds: 0, dds: 0 }
        : demand === "share"
          ? 1
          : 0;
    const reflected: boolean = demand !== "rate" && u > 0.5;
    const t: number = reflected ? 1 - u : u;
    const t2: number = t * t;
    if (demand === "rate") return 30 * t2 * (1 - 2 * u + t2);
    const firstHalf: number = t2 * t * remainder(t, 6 * t2);
    const s: number = reflected ? 1 - firstHalf : firstHalf;
    if (demand === "share") return s;
    const u2: number = reflected ? u * u : t2;
    return {
      s,
      ds: 30 * u2 * (1 - 2 * u + u2),
      dds: 60 * u * (1 - 3 * u + 2 * u2),
    };
  }
}
