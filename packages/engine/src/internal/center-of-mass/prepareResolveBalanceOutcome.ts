import type { IAutoMovieResolveBalanceOutcome, IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { STANDARD_GRAVITY } from "../physical-gravity/STANDARD_GRAVITY";
import { add, cross, dot, horizontal, length as lengthVector3, scale, subtract } from "../vectors/vector3";
import type { IBalanceMoment } from "./IBalanceMoment";
import type { IExitHull } from "./IExitHull";
import { prepareExit } from "./prepareExit";
import { prepareResolveCenterOfMassExtrapolate } from "./prepareResolveCenterOfMassExtrapolate";
import { prepareResolveCenterOfMassMargin } from "./prepareResolveCenterOfMassMargin";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

export function prepareResolveBalanceOutcome(
  props: Omit<IAutoMovieResolveBalanceOutcome.IProps, keyof IBalanceMoment>,
): (moment: IBalanceMoment) => IAutoMovieResolveBalanceOutcome.IOutcome {
  const { mass, length, reach, step } = props;
  const invalid: boolean =
    mass <= 0 || length <= 0 || reach <= 0 || step <= 0;
  const gravity: number = props.gravity ?? STANDARD_GRAVITY;

  // A pendulum without a positive length and gravity is prepared nowhere: the
  // read refuses it after the body's numbers and the support.
  const swings: boolean = !(length <= 0 || gravity <= 0);
  const w0: number = swings
    ? resolveCenterOfMassFrequency(
        length,
        gravity,
      )
    : Number.NaN;
  const extrapolate: (
    com: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ) => IAutoMovieVector3 = swings
    ? prepareResolveCenterOfMassExtrapolate(
        length,
        gravity,
      )
    : (com: IAutoMovieVector3): IAutoMovieVector3 => com;

  // The capture point beyond the base's edge diverges with the centre of
  // pressure held at that edge, `d(t) = d0 exp(ω0 t)`, until the first foot
  // lands; each foot catches it within its reach plus its half length, and
  // one that falls short moves the centre of pressure to its front edge and
  // leaves the rest to diverge over the next swing. The distance any number
  // of steps can catch is the recurrence's fixed point.
  const a: number = Math.exp(w0 * step);
  const caught: number = reach + props.margin;
  const capturable: number = (caught * a) / (a - 1);
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (
    moment: IBalanceMoment,
  ): IAutoMovieResolveBalanceOutcome.IOutcome => {
    if (invalid || (moment.first !== undefined && moment.first <= 0))
    throw new Error(
      "The balance outcome needs a positive mass, pendulum length, reach and step time",
    );
    if (moment.support.length === 0)
    throw new Error("The balance outcome needs a support point");
    if (!swings)
    resolveCenterOfMassFrequency(
      length,
      gravity,
    );
    const first: number = moment.first ?? step;
    const diverged: number = Math.exp(w0 * first);
    const converged: number = Math.exp(-w0 * first);
    const velocity: IAutoMovieVector3 = add(
      moment.velocity,
      scale(moment.impulse, 1 / mass),
    );
    const angular: IAutoMovieVector3 = cross(
      subtract(
        moment.at ?? moment.centre,
        moment.centre,
      ),
      moment.impulse,
    );
    const extrapolated: IAutoMovieVector3 = extrapolate(
      moment.centre,
      velocity,
    );
    const hull: IAutoMovieVector3[] = hullOf(moment.support);
    const exit: IExitHull = prepareExit(hull);
    const push: IAutoMovieVector3 = horizontal(
      moment.impulse,
    );
    const pushed: number = lengthVector3(push);
    const direction: IAutoMovieVector3 =
    pushed > 0
      ? scale(push, 1 / pushed)
      : { x: 0, y: 0, z: 0 };
    const centre: IAutoMovieVector3 = horizontal(
      moment.centre,
    );

  // The bounds along the push: leaving the base, and leaving every capture.
    const before: IAutoMovieVector3 = extrapolate(
      moment.centre,
      moment.velocity,
    );
    const lead: number = dot(
      horizontal(
        subtract(before, moment.centre),
      ),
      direction,
    );
    const edge: number = exit(centre, direction);
    const bounds: IAutoMovieResolveBalanceOutcome.IBounds = {
    absorb:
      pushed > 0
        ? mass * w0 * Math.max(0, exit(before, direction))
        : Number.POSITIVE_INFINITY,
    step:
      pushed > 0
        ? mass *
          w0 *
          Math.max(0, edge + capturable * converged - lead)
        : Number.POSITIVE_INFINITY,
  };

    const base: Omit<
    IAutoMovieResolveBalanceOutcome.IOutcome,
    "outcome" | "steps"
  > = {
    velocity,
    angular,
    extrapolated,
    bounds,
  };
    if (
    prepareResolveCenterOfMassMargin(hull)(
      extrapolated,
    ) > 0
  )
    return { ...base, outcome: "absorb", steps: [] };

  // Steps along the capture point's lead from the centre, from the base's
  // edge that way.
    const away: IAutoMovieVector3 = horizontal(
      subtract(extrapolated, moment.centre),
    );
    const distance: number = lengthVector3(away);
    const along: IAutoMovieVector3 =
    distance > 0
      ? scale(away, 1 / distance)
      : direction;
    const rim: number = exit(centre, along);
    let left: number = Math.max(0, distance - rim) * diverged;
    if (left >= capturable) return { ...base, outcome: "fall", steps: [] };
    const steps: IAutoMovieVector3[] = [];
    let from: IAutoMovieVector3 = add(
      centre,
      scale(along, rim),
    );
    for (;;) {
      if (left <= caught) {
        steps.push(
          add(
            from,
            scale(along, Math.min(left, reach)),
          ),
        );
        return { ...base, outcome: "step", steps };
      }
    // Below the fixed point the recurrence shrinks the distance, by
    // (a - 1)(d* - left) a step. Where that is under half the spacing of
    // doubles at `left` the arithmetic cannot tell `left` from d* and the
    // distance stays put forever. When exp(ω0 step) overflows, d* is not a
    // number though its limit is reach + margin, which this distance already
    // passes. Either way no representable number of steps catches the body:
    // the fixed point's own outcome, a fall.
      const next: number = (left - caught) * a;
      if (next >= left) return { ...base, outcome: "fall", steps: [] };
      steps.push(
        add(
          from,
          scale(along, reach),
        ),
      );
      from = add(
      from,
      scale(along, caught),
    );
      left = next;
    }
  };
}
