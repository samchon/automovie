import type { IAutoMovieProjectile, IAutoMovieProjectileContinue, IAutoMovieHit, IAutoMovieProjectileState, IAutoMovieVector3 } from "@automovie/interface";
import { resolveProjectileTangent } from "./resolveProjectileTangent";
import { add } from "../vectors/vector3";
import { dot } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { normalize } from "../vectors/vector3";
import { scale } from "../vectors/vector3";
import { subtract } from "../vectors/vector3";
import type { IProjectileContinueHeld } from "./IProjectileContinueHeld";
import { PROJECTILE_CONTINUE_STILL } from "./PROJECTILE_CONTINUE_STILL";
import { admitProjectileContinue } from "./admitProjectileContinue";
import { prepareProjectileContinueState } from "./prepareProjectileContinueState";
import { relaunchedProjectileContinue } from "./relaunchedProjectileContinue";

/**
 * What a projectile does after a contact, by the outcome the caller decided:
 *
 * - `stick`: it stops at the contact, its point carried `depth` on along its
 *   velocity into the struck body, and rests there;
 * - `bounce`: it leaves on a new flight from the contact, its velocity relative
 *   to the struck surface (`surface`, at rest when absent) split on the normal:
 *   the normal part reversed and scaled by the restitution, and the sliding of
 *   the contact point reduced by Coulomb friction's impulse, `min(mu (1 + e)
 *   |v_n|, J*)`, where `J*` is the impulse that stops the sliding (the
 *   rigid-body impact model of Brach, Mechanical Impact Dynamics, 1991, ch. 4,
 *   with its critical impulse ratio). A particle slides at its tangential
 *   velocity and `J* = |v_t|`. A `ball` of radius `r` and gyration `k` slides
 *   at `v_t - r (w x n)` for its spin `w`, and its spin takes up part of the
 *   impulse, so `J* = |s| k / (1 + k)`: a ball arriving without spin on a
 *   gripping bounce keeps `1 / (1 + k)` of its tangential speed, 3/5 for a thin
 *   shell (Cross 2002, Am J Phys 70:1093), and leaves turning at `w + J (n x
 *   s^) / (k r)`, the spin the next bounce reads; when `roll` is given and the
 *   rebound would rise less than the body's radius above the surface under
 *   gravity pressing toward the surface, it rolls instead;
 * - `roll`: it rolls along the surface with its velocity's tangential part,
 *   slowed at the rolling-resistance coefficient times the gravity pressing it
 *   on the surface, `a = c max(0, -g_n)`, to rest at `v^2 / (2 a)`;
 * - `pass`: it continues through on the same flight, losing a share of its speed.
 *
 * Every coefficient is the caller's: the engine names no projectile.
 * Restitution and the lost-speed share are finite values in [0, 1]; friction,
 * rolling resistance and embedding depth remain finite and nonnegative.
 * Gravity's pull along a tilted surface is not modelled in a roll, so a roll on
 * a slope keeps the deceleration of a level one (stated, not hidden). An
 * explicit roll with outward normal gravity is rejected: an unbound surface
 * cannot hold that body against gravity. Neutral normal gravity permits a
 * zero-resistance roll; it does not turn a bounce into one.
 * @param projectile The flight that made contact.
 * @param hit Its contact, with the surface's normal.
 * @param outcome What happens.
 * @returns The segment that follows, timed from the original flight's launch.
 * When the hit has no normal, a coefficient is negative,
 * restitution or speed loss exceeds one, or an explicit roll
 * would need a surface to pull against outward gravity.
 */
export function prepareProjectileContinue(
  projectile: IAutoMovieProjectile,
  outcome: IAutoMovieProjectileContinue.IOutcome,
): (hit: IAutoMovieHit) => IAutoMovieProjectileContinue.ISegment {
  // A contact without a normal is refused before an invalid projectile.
  const stateAt: (t: number) => IAutoMovieProjectileState =
    prepareProjectileContinueState(projectile);
  return (hit) => {
    if (hit.normal === undefined)
      throw new RangeError(
        "a projectile continues only from a contact with a normal",
      );
    const state: IAutoMovieProjectileState = stateAt(hit.time);
    const n: IAutoMovieVector3 = normalize(hit.normal);
    const held: IProjectileContinueHeld =
      state.rotation === undefined ? {} : { rotation: state.rotation };
    function roll(
      velocity: IAutoMovieVector3,
      resistance: number,
      normalGravity: number,
    ): IAutoMovieProjectileContinue.ISegment {
      admitProjectileContinue("rolling resistance", resistance);
      if (normalGravity > 0)
        throw new RangeError(
          "a projectile cannot roll against outward normal gravity",
        );
      const deceleration: number = resistance * Math.max(0, -normalGravity);
      const speed: number = length(velocity);
      const lasting: number =
        deceleration > 0 ? speed / deceleration : speed > 0 ? Infinity : 0;
      return {
        kind: "roll",
        start: hit.time,
        origin: state.position,
        velocity,
        deceleration,
        end: hit.time + lasting,
        ...held,
      };
    }
    switch (outcome.kind) {
      case "stick": {
        admitProjectileContinue("embedding depth", outcome.depth);
        const speed: number = length(state.velocity);
        return {
          kind: "rest",
          start: hit.time,
          position:
            speed > 0
              ? add(
                  state.position,
                  scale(
                    state.velocity,
                    outcome.depth / speed,
                  ),
                )
              : state.position,
          ...held,
        };
      }
      case "bounce": {
        admitProjectileContinue("restitution", outcome.restitution, 1);
        admitProjectileContinue("friction", outcome.friction);
        if (outcome.roll !== undefined) {
          admitProjectileContinue("rolling radius", outcome.roll.radius);
          admitProjectileContinue("rolling resistance", outcome.roll.resistance);
        }
        const surface: IAutoMovieVector3 = outcome.surface ?? PROJECTILE_CONTINUE_STILL;
        const ball: IAutoMovieProjectileContinue.IBall | undefined =
          outcome.ball;
        if (ball !== undefined) {
          if (ball.radius <= 0)
            throw new RangeError(
              `projectile ball radius must be positive, but was ${ball.radius}`,
            );
          if (ball.gyration <= 0)
            throw new RangeError(
              `projectile ball gyration must be positive, but was ${ball.gyration}`,
            );
        }

        // Newton's restitution and Coulomb's friction act on the velocity
        // relative to the struck surface.
        const relative: IAutoMovieVector3 = subtract(
          state.velocity,
          surface,
        );
        const approach: number = dot(relative, n);
        const across: IAutoMovieVector3 = subtract(
          relative,
          scale(n, approach),
        );
        const rebound: number = -outcome.restitution * approach;
        const tangent: ReturnType<typeof resolveProjectileTangent> =
          resolveProjectileTangent(
            across,
            n,
            outcome.friction * (1 + outcome.restitution) * Math.abs(approach),
            ball,
          );
        const kept: IAutoMovieVector3 = subtract(
          across,
          tangent.loss,
        );
        const velocity: IAutoMovieVector3 = add(
          surface,
          add(
            scale(n, rebound),
            kept,
          ),
        );

        // Only inward gravity can return the rebound to this surface.
        const normalGravity: number = dot(
          projectile.gravity,
          n,
        );
        const pull: number = Math.max(0, -normalGravity);
        if (
          outcome.roll !== undefined &&
          (pull > 0 ? (rebound * rebound) / (2 * pull) : Infinity) <
            outcome.roll.radius
        )
          return roll(
            subtract(
              velocity,
              scale(
                n,
                dot(velocity, n),
              ),
            ),
            outcome.roll.resistance,
            normalGravity,
          );
        return {
          kind: "flight",
          start: hit.time,
          ...(tangent.spin === undefined ? {} : { spin: tangent.spin }),
          projectile: relaunchedProjectileContinue(projectile, hit.time, {
            origin: state.position,
            velocity,
            ...(projectile.attitude === undefined ||
            projectile.attitude.kind === "velocity"
              ? {}
              : {
                  attitude: {
                    ...projectile.attitude,
                    ...(state.rotation === undefined
                      ? {}
                      : { rotation: state.rotation }),
                  },
                }),
          }),
        };
      }
      case "roll": {
        const normal = scale(
          n,
          dot(state.velocity, n),
        );
        return roll(
          subtract(state.velocity, normal),
          outcome.resistance,
          dot(projectile.gravity, n),
        );
      }
      case "pass": {
        admitProjectileContinue("speed loss", outcome.loss, 1);
        return {
          kind: "flight",
          start: hit.time,
          projectile: relaunchedProjectileContinue(projectile, hit.time, {
            origin: state.position,
            velocity: scale(
              state.velocity,
              1 - outcome.loss,
            ),
            ...(projectile.attitude === undefined ||
            projectile.attitude.kind === "velocity"
              ? {}
              : {
                  attitude: {
                    ...projectile.attitude,
                    ...(state.rotation === undefined
                      ? {}
                      : { rotation: state.rotation }),
                  },
                }),
          }),
        };
      }
    }
  };
}
