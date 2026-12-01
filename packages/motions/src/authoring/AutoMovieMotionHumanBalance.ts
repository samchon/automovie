import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionStack,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BALANCE_RANGE } from "../compose/internal/HUMAN_BALANCE_RANGE";
import { humanBalanceReadingPlacement } from "../compose/internal/humanBalanceReadingPlacement";
import { humanBalanceReadingProjected } from "../compose/internal/humanBalanceReadingProjected";
import type { IHumanBalanceReadingPlaced } from "../compose/internal/IHumanBalanceReadingPlaced";
import { prepareGroundedBalance } from "../everyday/internal/prepareGroundedBalance";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import type { IHumanChangeKey } from "../compose/prepared/IHumanChangeKey";
import { prepareHumanChange } from "../compose/prepared/prepareHumanChange";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { mixHumanPosture } from "../posture/internal/mixHumanPosture";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import type { IInfluenceKeyTime } from "./internal/IInfluenceKeyTime";
import { influenceKeyTimes } from "./internal/influenceKeyTimes";
import { readHumanStance } from "./internal/readHumanStance";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

/**
 * The body's balance over its support: the support polygon, the centre of
 * mass and its extrapolation (Hof, Gazendam and Sinke 2005), one reading that
 * judges a posture against its support, the centre kept over the support over
 * a window, and a lean into a sustained force.
 *
 * Balance is evaluated only on request or for a physical outcome (motion
 * laws, effector-goals.md "The root"): the readers cost one posture solve
 * each, and `keep` and `leanInto` add a modifier only where a law asks for
 * one.
 */
export namespace AutoMovieMotionHumanBalance {
  /**
   * The ground area a posture stands on: the convex hull of the soles that
   * bear, seen from above.
   *
   * Use it when only the support matters (to draw it, or to test a point you
   * already hold). For the support with the centre and the margin in one
   * reading, use `measure`.
   *
   * A sole point bears when it lies within 6 mm of its foot's lowest point,
   * so a raised heel
   * moves the support onto the forefoot. The hull's corners run
   * counter-clockwise seen from above, each at the height of the sole point it
   * came from. Skill and seed change nothing here.
   *
   * Refusals: none.
   *
   * Source: the base of support as the convex hull of the contact area (Hof,
   * Gazendam and Sinke 2005); Andrew's monotone chain for the hull.
   *
   * @param context The occurrence's context; its body sets the soles.
   * @param props The posture.
   * @returns The support polygon, world metres.
   */
  export function support(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ISupportProps,
  ): IAutoMovieMotionHumanBalance.IPolygon {
    return { points: read(context, props.posture).hull };
  }

  /**
   * Where the body's weight is and where it is heading: the whole-body centre
   * of mass and the extrapolated centre `x + v / omega` balance is judged by.
   *
   * Use it when only the centre matters (to aim a lean, to place a partner).
   * To judge it against the support in the same reading, use `measure`.
   *
   * The centre comes from the body's segment masses on one solve of the
   * posture. `omega = sqrt(g / l)` per second, where `l` is the centre's
   * height above the mean height of the support's corners: the linear
   * inverted pendulum's length, right for a crouch, a raised step and a slope
   * where a fixed leg length is not. Only the horizontal part of `velocity`
   * moves the extrapolated centre, which keeps the centre's height. Skill and
   * seed change nothing here.
   *
   * Refusals: none.
   *
   * Source: the extrapolated centre of mass (Hof, Gazendam and Sinke 2005);
   * the linear inverted pendulum (Kajita et al. 2001).
   *
   * @param context The occurrence's context; its body sets the masses.
   * @param props The posture and the centre's velocity.
   * @returns The centre, its extrapolation and omega, world metres.
   */
  export function centre(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ICentre,
  ): IAutoMovieMotionHumanBalance.ICentred {
    return centred(read(context, props.posture), props.velocity);
  }

  /**
   * The member of a one-parameter family of postures whose centre of mass
   * lies over a point: a limp body folded over a saddle or a rail comes to
   * rest where its centre is over the ridge, its trunk and legs hanging on
   * either side.
   *
   * Use it when a body hangs on one support and only the static equilibrium
   * decides how it hangs. For a body on its feet, judge the stance with
   * `measure` and shift it with `keep`.
   *
   * The family's centre must move monotonically along `axis` as the share
   * grows. The share is found on the centre's signed distance past `over`
   * along `axis` by the Illinois variant of regula falsi (Dowell and Jarratt
   * 1971), one posture solve per step, until the centre lies within 0.1 mm of
   * the point along the axis or a fixed budget of 30 steps is spent; the
   * result depends only on the family, so it is the same on every run. Skill
   * and seed change nothing here.
   *
   * Refusals: `base` (axis `posture`) when the centre lies on one side of the
   * point at both ends of the family, so no member balances there; widen the
   * family or move the point between its ends.
   *
   * Source: static equilibrium of a body on a single support, its centre of
   * mass on the support's vertical.
   *
   * @param context The occurrence's context; its body sets the masses.
   * @param props The family, the point and the axis.
   * @returns The poised share and its posture.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function poise(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.IPoise,
  ): IAutoMovieMotionHumanBalance.IPoised {
    function sample(share: number): IPoiseSample {
      const posture: IAutoMovieMotionHumanPosture = props.posture(share);
      const { centre } = humanBalanceReadingPlacement(context.body, posture);
      return {
        share,
        posture,
        distance: AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(centre, props.over),
          props.axis,
        ),
      };
    }
    let low: number = 0;
    let high: number = 1;
    const first: IPoiseSample = sample(low);
    if (first.distance === 0) return { share: first.share, posture: first.posture };
    const last: IPoiseSample = sample(high);
    if (last.distance === 0) return { share: last.share, posture: last.posture };
    if (first.distance > 0 === last.distance > 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "posture",
        value: null,
        reason: `the centre of mass lies ${first.distance > 0 ? "past" : "short of"} the point at both ends of the family`,
        fix: "widen the family or move the point between its ends",
      });
    // The Illinois variant of regula falsi (Dowell and Jarratt 1971): the
    // centre moves smoothly along the family, so it converges superlinearly
    // where bisection needs a solve per halved bracket. It stops at a tenth
    // of a millimetre along the axis, or after a fixed budget, so the result
    // depends only on the family.
    let fLow: number = first.distance;
    let fHigh: number = last.distance;
    let side: number = 0;
    let trial: IPoiseSample = first;
    for (let i: number = 0; i < POISE_BUDGET; ++i) {
      trial = sample((low * fHigh - high * fLow) / (fHigh - fLow));
      const { distance: value, share } = trial;
      if (Math.abs(value) <= POISE_TOLERANCE) break;
      if (value > 0 === fHigh > 0) {
        high = share;
        fHigh = value;
        if (side === 1) fLow /= 2;
        side = 1;
      } else {
        low = share;
        fLow = value;
        if (side === -1) fHigh /= 2;
        side = -1;
      }
    }
    return { share: trial.share, posture: trial.posture };
  }

  /**
   * How well a posture stands: its centre of mass, the support under it, and
   * how far the centre may move before the body must step.
   *
   * Use it to test a stance or a moment of a movement before choosing what to
   * do about it. A small or negative `margin` is the cue for `keep` (shift the
   * hips or the trunk over the support) or for a step
   * (`AutoMovieMotionHumanStep.stance` or `capture`). For the support or the
   * centre alone, `support` and `centre` read the same values.
   *
   * `centre`, `extrapolated` and `omega` are as `centre` gives them and
   * `support` as `support` gives it. `margin` is the metres from the
   * extrapolated centre to the support's nearest edge, positive inside and
   * negative outside; with no `velocity` it is the static margin. `offset` is
   * the metres the centre lies ahead of the support's middle along the
   * posture's heading, negative behind. With `shift`, every reading is of
   * the centre moved by it over the same bearing soles: test a weight shift
   * before making it, and refuse or step when its `margin` is negative. The
   * posture is solved once. Skill and seed change nothing here.
   *
   * Source: the margin of stability, the extrapolated centre's distance to the
   * base of support's boundary (Hof, Gazendam and Sinke 2005).
   *
   * @param context The occurrence's context; its body sets masses and soles.
   * @param props The posture, the centre's velocity and the shift.
   * @returns The balance reading.
   */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.IMeasure,
  ): IAutoMovieMotionHumanBalance.IMeasured {
    const reading: IRead = shifted(read(context, props.posture), props.shift);
    const weighed: IAutoMovieMotionHumanBalance.ICentred = centred(
      reading,
      props.velocity,
    );
    return {
      ...weighed,
      support: { points: reading.hull },
      margin: AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
        weighed.extrapolated,
        reading.hull,
      ),
      offset: humanBalanceReadingProjected(reading.placed, props.posture.yaw),
    };
  }

  /**
   * Keeps the centre of mass over the support over a window: a
   * `balance`-stage modifier that shifts the hips (or tips the trunk) by the
   * least amount that brings the centre onto the bearing soles' hull.
   *
   * Use it only on request or for a physical outcome: a reach or a load that
   * would carry the centre off the feet. For a limb held out ahead, the
   * cheaper `AutoMovieMotionHumanTrunk.counterbalance`; for a sustained
   * external force, `leanInto`; when the needed shift is too large, a step
   * (`AutoMovieMotionHumanStep.stance` or `capture`).
   *
   * Two forms. Between two instants (`IKeep`): `by` is the shifted part, the
   * hips when absent, and the shift blends in and out over the phases'
   * default ramps. Over a law's declared physical window (`IKeepWindow`): the
   * window's part, weight and minimum-jerk ramps apply as declared, in action
   * seconds, and a null window keeps nothing. With the hips, the root moves
   * along the heading onto the support's sagittal span; with the trunk, the
   * trunk pitches about the hips. No event, no defaults. Skill and seed change
   * nothing here.
   *
   * Source: the base of support and the centre's projection (Hof, Gazendam
   * and Sinke 2005); the hip strategy of postural control (Horak and Nashner
   * 1986).
   *
   * @param context The occurrence's context.
   * @param props The window: two instants of the phases or a declared window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `by` when the centre lies
   *   more than the shift range, 0.4 m, off the support
   *   at the window's opening, middle or close (fix: step under the load, or
   *   reach less).
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props:
      | IAutoMovieMotionHumanBalance.IKeep<Instant>
      | IAutoMovieMotionHumanBalance.IKeepWindow,
  ): IAutoMovieMotionHumanPreparedPart {
    if (props.window === null) return prepareHumanPart({});
    const instants: IAutoMovieMotionHumanBalance.IKeep<Instant> | undefined =
      betweenInstants(props) ? props : undefined;
    const window: IAutoMovieMotionHumanBalanceWindow =
      instants === undefined
        ? props.window!
        : {
            from: instants.phases.at(instants.from),
            to: instants.phases.at(instants.to),
            by: instants.by ?? "hips",
            weight: 1,
            ramp: { in: 0, out: 0 },
          };
    const influence: IAutoMovieMotionInfluence =
      instants === undefined
        ? {
            from: window.from,
            to: window.to,
            rise: window.ramp.in,
            fall: window.ramp.out,
            peak: 1,
          }
        : instants.phases.influence({ from: instants.from, to: instants.to });
    for (const seconds of [
      window.from,
      (window.from + window.to) / 2,
      window.to,
    ])
      admitKept(context, window, seconds);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, true).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = readHumanStance(
              context,
              key.time,
            );
            context.work?.({
              kind: "solve",
              operation: "humanBalanceShift",
              command: "AutoMovieMotionHumanBalance.keep",
            });
            return {
              ...key,
              beneath,
              changed: mixHumanPosture(
                beneath,
                prepareGroundedBalance(context.body, {
                  ...window,
                  ramp: { in: 0, out: 0 },
                })(beneath, key.time, (): IAutoMovieMotionHumanPosture => beneath),
                AutoMovieEngineMotionStack.weight(influence, key.time),
              ),
            };
          },
        ),
        influence.from,
        influence.to,
      ),
    });
  }

  /**
   * Leans the body into a sustained force so the force's moment is met by
   * the body weight's: a change over the body beneath that moves the centre of
   * mass horizontally, the feet staying planted (the ankle strategy).
   *
   * Use it for pushing a cart, pulling a rope, steadying a ladder another
   * person climbs, or carrying a weight at the hands. For a centre that only
   * has to stay over the feet, `keep`; for a limb held out ahead,
   * `AutoMovieMotionHumanTrunk.counterbalance`.
   *
   * The force on the body: a stated `force` acts at its frame as given; a
   * carried `weight` hangs `share` of body mass straight down, split evenly
   * between the holding frames; a partner's `load` reaches the body along the
   * line from the partner's centre of mass to the `through` frame, its
   * vertical part the partner's weight (a strut through the held frame),
   * read live at every second. The centre moves by `delta` with
   * `W delta_z = -tau_x` and `W delta_x = tau_z`, where `W` is the body
   * weight and `tau = r x F` the force's moment about the point between the
   * feet on the floor: the horizontal moment balance of a rigid body on its
   * ankles. With `by` `root` (the default) the hips carry the whole body by
   * `delta`. With `by` `trunk` the head, arms and trunk tip about the hips
   * instead, by the least angle whose centre shift, `HAT_MASS` of the body's
   * mass moved `HAT_CENTRE` of the hips-to-shoulders height up the trunk,
   * equals `delta`: `asin(|delta| / (HAT_MASS · HAT_CENTRE · h))`, shared
   * evenly between the spine and the chest, forward or sideways as `delta`
   * points in the body's frame (the trunk leans away from a bag held at the
   * side, Zhang, Ye and Wang 2010). The lean ramps in and out over the
   * phases' default ramps. No event, no defaults. Skill and seed change
   * nothing here.
   *
   * Source: static moment balance about the ankles (Winter, Biomechanics and
   * Motor Control of Human Movement, 4th ed.); segment masses for the carried
   * weight and the head, arms and trunk (Winter's Table 4.1); the trunk's
   * lateral lean under a one-hand load (Zhang, Ye and Wang 2010, Comput
   * Methods Biomech Biomed Engin 13:339).
   *
   * @param context The occurrence's context.
   * @param props The phases, the force and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `force` when the lean the
   *   force needs at the window's opening is longer than the shift range,
   *   0.4 m (fix: brace with a step or take a smaller force).
   */
  export function leanInto<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBalance.ILeanInto<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence({
      from: props.from,
      to: props.to,
    });
    const needed: IAutoMovieVector3 = leant(context, props.force, influence.from);
    const length: number = Math.hypot(needed.x, needed.z);
    if (length > HUMAN_BALANCE_RANGE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "force",
        value: length,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: HUMAN_BALANCE_RANGE,
          unit: "metres",
        },
        reason: `the force needs the centre ${length.toFixed(3)} m off the ankles, beyond the ${HUMAN_BALANCE_RANGE} m a lean reaches`,
        fix: "brace with a step or take a smaller force",
      });
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, true).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = readHumanStance(
              context,
              key.time,
            );
            const delta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
              leant(context, props.force, key.time),
              AutoMovieEngineMotionStack.weight(influence, key.time),
            );
            return {
              ...key,
              beneath,
              changed:
                props.by === "trunk"
                  ? tipped(context, beneath, delta)
                  : {
                      ...beneath,
                      root: AutoMovieEngineVector3.add(beneath.root, delta),
                    },
            };
          },
        ),
        influence.from,
        influence.to,
      ),
    });
  }
}

/*
 * A posture with its head, arms and trunk tipped about the hips so their
 * centre moves the whole body's by `delta` (world, horizontal): the angle's
 * sine is the HAT centre's shift over its height above the hips, split
 * evenly between the spine and the chest. Forward flexion is a joint's first
 * angle and a lean to the body's right its second.
 */
function tipped(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  delta: IAutoMovieVector3,
): IAutoMovieMotionHumanPosture {
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const height: number = HAT_CENTRE * (m.shoulderHeight - m.hipHeight);
  const yaw: number = (posture.yaw * Math.PI) / 180;
  // The body's forward and left on the floor at its heading.
  const ahead: number = delta.x * Math.sin(yaw) + delta.z * Math.cos(yaw);
  const left: number = delta.x * Math.cos(yaw) - delta.z * Math.sin(yaw);
  function angle(shift: number): number {
    const sine: number = shift / (HAT_MASS * height);
    return (Math.asin(Math.max(-1, Math.min(1, sine))) * 180) / Math.PI;
  }
  const add: readonly [number, number, number] = [
    angle(ahead) / 2,
    angle(-left) / 2,
    0,
  ];
  function sum(
    held: readonly [number, number, number] | undefined,
  ): readonly [number, number, number] {
    return [
      (held?.[0] ?? 0) + add[0],
      (held?.[1] ?? 0) + add[1],
      (held?.[2] ?? 0) + add[2],
    ];
  }
  return {
    ...posture,
    joints: {
      ...posture.joints,
      spine: sum(posture.joints.spine),
      chest: sum(posture.joints.chest),
    },
  };
}

/*
 * The head, arms and trunk's share of the body's mass (Winter 2009,
 * Biomechanics and Motor Control of Human Movement, 4th ed., Table 4.1).
 */
const HAT_MASS: number = 0.678;

/*
 * Where the head, arms and trunk's centre of mass lies from the hips to the
 * shoulders, as a share (Winter 2009, Table 4.1).
 */
const HAT_CENTRE: number = 0.626;

/*
 * Refuse a centre beyond the shift range off the support at a second.
 */
function admitKept(
  context: IAutoMovieMotionHumanActionContext,
  window: IAutoMovieMotionHumanBalanceWindow,
  seconds: number,
): void {
  const margin: number =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassMargin(
      ...placedCentre(context, readHumanStance(context, seconds)),
    );
  if (margin < -HUMAN_BALANCE_RANGE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "by",
      value: window.by,
      feasible: {
        kind: "range",
        minimum: -HUMAN_BALANCE_RANGE,
        maximum: null,
        unit: "metres",
      },
      reason: `the centre lies ${(-margin).toFixed(3)} m off the support at ${seconds.toFixed(3)} s, beyond the ${HUMAN_BALANCE_RANGE} m a ${window.by} shift reaches`,
      fix: "step under the load (Step.stance) or reach less",
    });
}

/*
 * How far the body's centre moves off its ankles so its weight's moment meets a
 * force's at a second, world metres.
 */
function leant(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  seconds: number,
): IAutoMovieVector3 {
  const posture: IAutoMovieMotionHumanPosture = readHumanStance(
    context,
    seconds,
  );
  const weight: number =
    context.body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const moment: IAutoMovieVector3 = forces(
    context,
    force,
    seconds,
    (at: number): IAutoMovieMotionHumanPosture => readHumanStance(context, at),
  ).reduce(
    (sum: IAutoMovieVector3, applied: IApplied): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        sum,
        AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.subtract(applied.at, feet(posture)),
          applied.force,
        ),
      ),
    { x: 0, y: 0, z: 0 },
  );
  return { x: moment.z / weight, y: 0, z: -moment.x / weight };
}

/*
 * Whether a keep names two instants rather than a declared window.
 */
function betweenInstants<Instant extends string>(
  props:
    | IAutoMovieMotionHumanBalance.IKeep<Instant>
    | IAutoMovieMotionHumanBalance.IKeepWindow,
): props is IAutoMovieMotionHumanBalance.IKeep<Instant> {
  return props.window === undefined;
}

/*
 * How far along its axis `poise` may leave the centre from the point, metres:
 * a tenth of a millimetre, far below a displayed pixel at any framing.
 */
const POISE_TOLERANCE: number = 1e-4;

/*
 * The most posture solves `poise` spends after its two ends; the Illinois
 * iteration reaches the tolerance in a handful on a smooth family.
 */
const POISE_BUDGET: number = 30;

/* One evaluated member of a posture family and its signed distance. */
interface IPoiseSample extends IAutoMovieMotionHumanBalance.IPoised {
  distance: number;
}

/*
 * One reading of a posture: the placed centre and soles, and their hull.
 */
interface IRead {
  placed: IHumanBalanceReadingPlaced;
  hull: IAutoMovieVector3[];
}

/*
 * A force on the body and the point it acts at, world.
 */
interface IApplied {
  force: IAutoMovieVector3;
  at: IAutoMovieVector3;
}

function read(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IRead {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    context.body,
    posture,
  );
  return { placed, hull: AutoMovieEngineMath.convexHull2D(placed.base) };
}

/*
 * A reading whose centre is moved by a shift over the same bearing points, so
 * every value `measure` derives from the centre judges the shifted one.
 */
function shifted(reading: IRead, shift: IAutoMovieVector3 | undefined): IRead {
  if (shift === undefined) return reading;
  return {
    ...reading,
    placed: {
      ...reading.placed,
      centre: AutoMovieEngineVector3.add(reading.placed.centre, shift),
    },
  };
}

/*
 * The centre and the bearing points of a posture, as the margin reads them.
 */
function placedCentre(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): [IAutoMovieVector3, IAutoMovieVector3[]] {
  const placed: IHumanBalanceReadingPlaced = humanBalanceReadingPlacement(
    context.body,
    posture,
  );
  return [placed.centre, placed.base];
}

/*
 * The centre, omega and extrapolated centre of a reading. The pendulum's
 * length is the centre's height above the support's mean corner height.
 */
function centred(
  reading: IRead,
  velocity: IAutoMovieVector3 | undefined,
): IAutoMovieMotionHumanBalance.ICentred {
  const centre: IAutoMovieVector3 = reading.placed.centre;
  const floor: number =
    reading.hull.reduce(
      (sum: number, point: IAutoMovieVector3): number => sum + point.y,
      0,
    ) / reading.hull.length;
  const omega: number = Math.sqrt(
    AutoMovieEngineGravity.STANDARD / (centre.y - floor),
  );
  return {
    centre,
    omega,
    extrapolated: {
      x: centre.x + (velocity?.x ?? 0) / omega,
      y: centre.y,
      z: centre.z + (velocity?.z ?? 0) / omega,
    },
  };
}

/*
 * The point between the feet on the floor: the planted leg goals' mean
 * ankle, or the root over the lowest goal when a leg carries none.
 */
function feet(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
  const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
  if (left !== undefined && right !== undefined)
    return AutoMovieEngineVector3.lerp(left, right, 0.5);
  const one: IAutoMovieVector3 | undefined = left ?? right;
  return { x: posture.root.x, y: one?.y ?? 0, z: posture.root.z };
}

/*
 * The forces a leaned-into force applies to the body at a second.
 */
function forces(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  seconds: number,
  before: (seconds: number) => IAutoMovieMotionHumanPosture,
): IApplied[] {
  function at(target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 {
    return prepareHumanFrame(context, target).at(seconds, before).position;
  }
  if (force.type === "force")
    return [{ force: force.newtons, at: at(force.at) }];
  if (force.type === "weight") {
    const each: number =
      (force.share *
        context.body.massModel.mass *
        AutoMovieEngineGravity.STANDARD) /
      Math.max(1, force.at.length);
    return force.at.map(
      (target: IAutoMovieMotionFrameTarget): IApplied => ({
        force: { x: 0, y: -each, z: 0 },
        at: at(target),
      }),
    );
  }
  const through: IAutoMovieVector3 = at(force.through);
  const partner: IAutoMovieVector3 = prepareHumanFrame(context, { type: "root", entity: force.subject }).at(seconds, before).position;
  const load: number =
    context.performer(force.subject).body.massModel.mass *
    AutoMovieEngineGravity.STANDARD;
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    through,
    partner,
  );
  const drop: number = Math.max(Math.abs(line.y), 1e-3);
  return [
    {
      force: AutoMovieEngineVector3.scale(line, load / drop),
      at: through,
    },
  ];
}
