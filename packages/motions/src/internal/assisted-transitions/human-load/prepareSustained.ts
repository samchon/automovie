import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanForce, IAutoMovieVector3 } from "@automovie/interface";

import { prepareAt as humanForcePrepareAt } from "../../force-exchange/human-force/prepareAt";

/*
 * Loads, a moving support and slips: the one owner of a carried mass leaning a
 * body, of a support's acceleration acting on its rider, and of a planted
 * foot's required friction.
 *
 * - **Load.** A mass `m` carried `d` ahead of the body's centre, along its
 *   facing, moves the combined centre `m d / (M + m)` ahead. The body leans
 *   back about its base as an inverted pendulum of its own mass `M` at its
 *   centre's height `h` until the moments balance, `M h sin θ = m d`, which
 *   puts the combined centre back over the base (static moment balance).
 * - **Moving support.** A support accelerating at `a` acts on its rider as the
 *   inertial force `-M a` at the centre of mass, a sustained force of the force
 *   input (`HumanForce.ISustained`). Held still, the force shifts the centre of
 *   pressure by `h a / g`; the rider tips over the base's edge when that shift
 *   passes the base's half-length along it, the static tipping bound.
 * - **Slip.** A planted foot holds while the friction it needs, the horizontal
 *   over the vertical ground reaction, stays within the surface's coefficient
 *   (Coulomb). The reactions of the bearing feet sum to `M (a + g)` with `a`
 *   the centre's acceleration, so the ratio is `|a_h| / (g + a_y)` whatever
 *   their share: the required coefficient of friction, as the research defines
 *   it after Redfern et al. 2001 (not yet read at the source).
 *
 * First pass: the lean is the whole body's about its base, not split between
 * the trunk and the ankles; the required friction ignores the swing leg's own
 * dynamics, as the definition does.
 */

/**
 * The sum of the sustained forces on a person at a film second.
 * Parameter forces: The forces.
 * Parameter subject: The person.
 * Returns: The reader of world newtons.
 */
export function prepareSustained(
  forces: readonly IAutoMovieMotionHumanForce[],
  subject: string,
): (t: number) => IAutoMovieVector3 {
  const values: ((t: number) => IAutoMovieVector3)[] = forces.flatMap(
    (
      f: IAutoMovieMotionHumanForce,
    ): ((t: number) => IAutoMovieVector3)[] =>
      f.subject === subject && f.kind === "sustained"
        ? [humanForcePrepareAt(f)]
        : [],
  );
  return (t: number): IAutoMovieVector3 => {
    let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const value of values)
      sum = AutoMovieEngineVector3.add(sum, value(t));
    return sum;
  };
}
