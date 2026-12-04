import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { StaggerPendulum } from "./StaggerPendulum";
import { prepareStaggerPendulum } from "./stagger-pendulum/prepareStaggerPendulum";
import { prepareStaggerCapture } from "./prepareStaggerCapture";
import { STAGGER_MAX_STEPS } from "./stagger-bounds/STAGGER_MAX_STEPS";
import { STAGGER_SPEED_RESOLUTION } from "./stagger-bounds/STAGGER_SPEED_RESOLUTION";
import { STAGGER_VERIFICATION_BAND } from "./stagger-bounds/STAGGER_VERIFICATION_BAND";
import type { IStaggerPendulumEntry } from "./stagger-pendulum-entry/IStaggerPendulumEntry";
import {
  prepareStaggerPendulumEntry,
} from "./stagger-pendulum-entry/prepareStaggerPendulumEntry";
import { prepareStaggerRecovery } from "./stagger-recover/prepareStaggerRecovery";

/**
 * The fastest push along a direction a body catches in `STEPS` recovery steps,
 * to `RESOLUTION` and then floored to a whole centimetre per second, with every
 * speed of that grid over `VERIFIED` below it caught too.
 *
 * The pendulum alone, its steps unadmitted by the legs, catches at least what
 * the whole model catches, exactly: the whole model places every step, the
 * close and the settling as the pendulum does and only refuses those the legs
 * do not hold (`staggerRecover.recover`). So the pendulum's fastest caught
 * speed bounds the limit from above, and the whole model is bisected between
 * none and that bound. A bound the whole model catches is the limit at once.
 * Parameter body: The body.
 * Parameter entry: The posture the push meets.
 * Parameter push: The push's horizontal unit direction, world.
 * Parameter above: A speed it does not catch, m/s.
 * Parameter fixed: The entry's geometry (`staggerPendulumEntry.prepare`) of this
 * same body and entry, shared with the plan that was refused; read here when
 * absent.
 * Returns: M/s, a whole centimetre per second.
 */
export function staggerLimit(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  push: IAutoMovieVector3,
  above: number,
  fixed: IStaggerPendulumEntry = prepareStaggerPendulumEntry(
    body,
    entry,
  ),
): number {
  // The search runs on the fixed grid of `RESOLUTION` multiples, so the
  // limit does not depend on the refused speed that asked for it: index
  // 0 (no push) is caught, and the first index at or over `above` is not.
  const R: number = STAGGER_SPEED_RESOLUTION;

  // Koolen's `STEPS`-step capture distance bounds the bracket: a push's
  // extrapolated centre of mass lies at least v / omega0 less the centre's
  // distance from its nearer ankle from that ankle, so no push over
  // omega0 (d_STEPS + that distance) is caught (`staggerCapture`).
  const still: StaggerPendulum = prepareStaggerPendulum(
    body,
    entry,
    push,
    fixed,
  );
  const near: number = Math.min(
    ...(["left", "right"] as const).map((side: AutoMovieHumanSide): number =>
      Math.hypot(
        fixed.centre.x - fixed.entered[side].ankle.x,
        fixed.centre.z - fixed.entered[side].ankle.z,
      ),
    ),
  );
  const screened: number =
    fixed.w *
    (prepareStaggerCapture(still).distance(STAGGER_MAX_STEPS) + near);
  const top: number =
    Math.ceil(Math.min(above, screened) / R - 1e-9) +
    (screened < above ? 1 : 0);
  function probe(catches: (speed: number) => boolean): (k: number) => boolean {
    return (k: number): boolean => {
      if (k <= 0) return true;
      if (k >= top) return false;
      return catches(k * R);
    };
  }
  function bisect(
    lo: number,
    hi: number,
    caught: (k: number) => boolean,
  ): number {
    while (hi - lo > 1) {
      const mid: number = (lo + hi) >> 1;
      if (caught(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  const pendulumRecover: ReturnType<typeof prepareStaggerRecovery> =
    prepareStaggerRecovery(body, entry, push, 1, false, fixed);
  const wholeRecover: ReturnType<typeof prepareStaggerRecovery> =
    prepareStaggerRecovery(body, entry, push, 1, true, fixed);
  const pendulum: (k: number) => boolean = probe(
    (speed: number): boolean => pendulumRecover(speed) !== null,
  );
  const whole: (k: number) => boolean = probe(
    (speed: number): boolean => wholeRecover(speed) !== null,
  );
  const bound: number = bisect(0, top, pendulum);

  // The limit stands with its band verified: every speed of the grid over
  // `VERIFIED` below it is caught too; a refused one below it moves the
  // search under it.
  const band: number = Math.round(STAGGER_VERIFICATION_BAND / R);
  let found: number = whole(bound) ? bound : bisect(0, bound, whole);
  for (;;) {
    let refused: number = -1;
    for (let i: number = 1; i <= band && found - i > 0; i++)
      if (!whole(found - i)) {
        refused = found - i;
        break;
      }
    if (refused < 0) break;
    found = bisect(0, refused, whole);
  }
  return Math.floor(found * R * 100 + 1e-9) / 100;
}
