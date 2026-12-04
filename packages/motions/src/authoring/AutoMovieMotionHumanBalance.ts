import {
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionStack,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionInfluence,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BALANCE_RANGE } from "../compose/internal/HUMAN_BALANCE_RANGE";
import type { IHumanBalanceReadingPlaced } from "../internal/balance-reading/IHumanBalanceReadingPlaced";
import { humanBalanceReadingProjected } from "../internal/balance-reading/humanBalanceReadingProjected";
import { placeHumanRoot } from "../compose/internal/placeHumanRoot";
import { prepareHumanBalanceReadingHeading } from "../internal/balance-reading/prepareHumanBalanceReadingHeading";
import { prepareHumanBalanceReadingPlacement } from "../internal/balance-reading/prepareHumanBalanceReadingPlacement";
import type { IHumanChangeKey } from "../internal/prepared-tracks/IHumanChangeKey";
import { prepareHumanChange } from "../internal/prepared-tracks/prepareHumanChange";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { prepareGroundedBalance } from "../everyday/internal/prepareGroundedBalance";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareMixHumanPosture } from "../posture/internal/prepareMixHumanPosture";
import type { IHumanFrameReader } from "./internal/IHumanFrameReader";
import type { IInfluenceKeyTime } from "./internal/IInfluenceKeyTime";
import { influenceKeyTimes } from "./internal/influenceKeyTimes";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareReadHumanStance } from "./internal/prepareReadHumanStance";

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
   * Prepare a lateral weight shift over the standing entry's feet.
   *
   * The signed distance is in the performer's frame, positive to the left.
   * Check the static margin at the translated posture once. The centre's
   * straight path stays within the convex support when its endpoints do.
   *
   * @param context The standing entry and its body.
   * @param by The nonzero distance in metres.
   * @returns The heading and unsigned distance for a trunk lean.
   * @throws {AutoMovieMotionHumanRefusal} `base` for a nonstanding entry, or
   *   `parameter` on `by` for zero travel or a shifted centre outside the support.
   */
  export function lateralShift(
    context: IAutoMovieMotionHumanActionContext,
    by: number,
  ): Required<Pick<IAutoMovieMotionHumanTrunk.ILean, "toward" | "shift">> {
    const shift: number = AutoMovieMotionHumanRefusal.Bound.above(
      "by",
      Math.abs(by),
      0,
      "m",
    );
    if (context.entry.base.kind !== "standing")
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: context.entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing on both feet"] },
        reason: "a planted weight shift requires both feet planted on the ground",
        fix: "establish a standing pose on both feet before shifting",
      });
    AutoMovieMotionHumanRefusal.Bound.least(
      "by",
      prepareMeasure(context)({
        posture: placeHumanRoot(context.entry.posture, {
          point: { x: by, y: 0, z: 0 },
          yaw: 0,
        }),
      }).margin,
      0,
      "m",
    );
    return {
      toward: { type: "heading", azimuth: by > 0 ? 90 : -90 },
      shift,
    };
  }

  /**
   * The ground area a posture stands on: the convex hull of the soles that
   * bear, seen from above.
   *
   * Use it when only the support matters (to draw it, or to test a point you
   * already hold). For the support with the centre and the margin in one
   * reading, use `prepareMeasure`.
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
   * @returns The reader, of a posture: the support polygon, world metres.
   */
  export function prepareSupport(
    context: IAutoMovieMotionHumanActionContext,
  ): (
    props: IAutoMovieMotionHumanBalance.ISupportProps,
  ) => IAutoMovieMotionHumanBalance.IPolygon {
    const read: (posture: IAutoMovieMotionHumanPosture) => IRead =
      prepareRead(context);
    return (
      props: IAutoMovieMotionHumanBalance.ISupportProps,
    ): IAutoMovieMotionHumanBalance.IPolygon => ({
      points: read(props.posture).hull,
    });
  }

  /**
   * Where the body's weight is and where it is heading: the whole-body centre
   * of mass and the extrapolated centre `x + v / omega` balance is judged by.
   *
   * Use it when only the centre matters (to aim a lean, to place a partner).
   * To judge it against the support in the same reading, use `prepareMeasure`.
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
   * @returns The reader, of a posture and the centre's velocity: the centre,
   *   its extrapolation and omega, world metres.
   */
  export function prepareCentre(
    context: IAutoMovieMotionHumanActionContext,
  ): (
    props: IAutoMovieMotionHumanBalance.ICentre,
  ) => IAutoMovieMotionHumanBalance.ICentred {
    const read: (posture: IAutoMovieMotionHumanPosture) => IRead =
      prepareRead(context);
    return (
      props: IAutoMovieMotionHumanBalance.ICentre,
    ): IAutoMovieMotionHumanBalance.ICentred =>
      centred(read(props.posture), props.velocity);
  }

  /**
   * The member of a one-parameter family of postures whose centre of mass
   * lies over a point: a limp body folded over a saddle or a rail comes to
   * rest where its centre is over the ridge, its trunk and legs hanging on
   * either side.
   *
   * Use it when a body hangs on one support and only the static equilibrium
   * decides how it hangs. For a body on its feet, judge the stance with
   * `prepareMeasure` and shift it with `keep`.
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
    const sample: (ratio: number) => IPoiseSample = preparePoiseSample(
      context,
      props,
    );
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
   * centre alone, `prepareSupport` and `prepareCentre` read the same values.
   *
   * `centre`, `extrapolated` and `omega` are as `prepareCentre` gives them and
   * `support` as `prepareSupport` gives it. `margin` is the metres from the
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
   * @returns The reader, of a posture, the centre's velocity and the shift: the
   *   balance reading.
   */
  export function prepareMeasure(
    context: IAutoMovieMotionHumanActionContext,
  ): (
    props: IAutoMovieMotionHumanBalance.IMeasure,
  ) => IAutoMovieMotionHumanBalance.IMeasured {
    const read: (posture: IAutoMovieMotionHumanPosture) => IRead =
      prepareRead(context);
    const heading = prepareHumanBalanceReadingHeading();
    return (
      props: IAutoMovieMotionHumanBalance.IMeasure,
    ): IAutoMovieMotionHumanBalance.IMeasured => {
      const reading: IRead = shifted(read(props.posture), props.shift);
      const weighed: IAutoMovieMotionHumanBalance.ICentred = centred(
        reading,
        props.velocity,
      );
      return {
        ...weighed,
        support: { points: reading.hull },
        margin: AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
          reading.hull,
        )(weighed.extrapolated),
        offset: humanBalanceReadingProjected(
          reading.placed,
          heading(props.posture.yaw),
        ),
      };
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
            start: instants.phases.time(instants.start),
            end: instants.phases.time(instants.end),
            by: instants.by ?? "hips",
            weight: 1,
            ramp: { in: 0, out: 0 },
          };
    const influence: IAutoMovieMotionInfluence =
      instants === undefined
        ? {
            start: window.start,
            end: window.end,
            rise: window.ramp.in,
            fall: window.ramp.out,
            peak: 1,
          }
        : instants.phases.influence({
            start: instants.start,
            end: instants.end,
          });
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const admitKept: (t: number) => void = prepareAdmitKept(
      context,
      window,
      stance,
    );
    for (const t of [window.start, (window.start + window.end) / 2, window.end])
      admitKept(t);
    const weigh: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    const grounded: ReturnType<typeof prepareGroundedBalance> =
      prepareGroundedBalance(context.body, {
        ...window,
        ramp: { in: 0, out: 0 },
      });
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, true).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            context.work?.({
              kind: "solve",
              operation: "humanBalanceShift",
              command: "AutoMovieMotionHumanBalance.keep",
            });
            const settled: IAutoMovieMotionHumanPosture = grounded(
              beneath,
              key.time,
              (): IAutoMovieMotionHumanPosture => beneath,
            );
            return {
              ...key,
              beneath,
              changed: prepareMixHumanPosture(beneath, settled)(weigh(key.time)),
            };
          },
        ),
        influence.start,
        influence.end,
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
      start: props.start,
      end: props.end,
    });
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const leant: (t: number) => IAutoMovieVector3 = prepareLeant(
      context,
      props.force,
      stance,
    );
    const tipped: (
      posture: IAutoMovieMotionHumanPosture,
      delta: IAutoMovieVector3,
    ) => IAutoMovieMotionHumanPosture = prepareTipped(context);
    const needed: IAutoMovieVector3 = leant(influence.start);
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
    const weigh: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, true).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            const delta: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
              leant(key.time),
              weigh(key.time),
            );
            return {
              ...key,
              beneath,
              changed:
                props.by === "trunk"
                  ? tipped(beneath, delta)
                  : {
                      ...beneath,
                      root: AutoMovieEngineVector3.add(beneath.root, delta),
                    },
            };
          },
        ),
        influence.start,
        influence.end,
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
function prepareTipped(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
  delta: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const height: number = HAT_CENTRE * (m.shoulderHeight - m.hipHeight);
  function angle(shift: number): number {
    const sine: number = shift / (HAT_MASS * height);
    return (Math.asin(Math.max(-1, Math.min(1, sine))) * 180) / Math.PI;
  }
  return (
    posture: IAutoMovieMotionHumanPosture,
    delta: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    const yaw: number = (posture.yaw * Math.PI) / 180;
    // The body's forward and left on the floor at its heading.
    const ahead: number = delta.x * Math.sin(yaw) + delta.z * Math.cos(yaw);
    const left: number = delta.x * Math.cos(yaw) - delta.z * Math.sin(yaw);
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
function prepareAdmitKept(
  context: IAutoMovieMotionHumanActionContext,
  window: IAutoMovieMotionHumanBalanceWindow,
  stance: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => void {
  const placedCentre: (
    posture: IAutoMovieMotionHumanPosture,
  ) => [IAutoMovieVector3, IAutoMovieVector3[]] = preparePlacedCentre(context);
  return (t: number): void => {
    const [centre, base]: [IAutoMovieVector3, IAutoMovieVector3[]] =
      placedCentre(stance(t));
    const margin: number =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(base)(
        centre,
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
        reason: `the centre lies ${(-margin).toFixed(3)} m off the support at ${t.toFixed(3)} s, beyond the ${HUMAN_BALANCE_RANGE} m a ${window.by} shift reaches`,
        fix: "step under the load (Step.stance) or reach less",
      });
  };
}

/*
 * How far the body's centre moves off its ankles so its weight's moment meets a
 * force's at a second, world metres.
 */
function prepareLeant(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  stance: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieVector3 {
  const weight: number =
    context.body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const forces: (t: number) => IApplied[] = prepareForces(
    context,
    force,
    stance,
  );
  return (t: number): IAutoMovieVector3 => {
    const posture: IAutoMovieMotionHumanPosture = stance(t);
    const base: IAutoMovieVector3 = feet(posture);
    const moment: IAutoMovieVector3 = forces(t).reduce(
      (sum: IAutoMovieVector3, applied: IApplied): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(applied.at, base),
            applied.force,
          ),
        ),
      { x: 0, y: 0, z: 0 },
    );
    return { x: moment.z / weight, y: 0, z: -moment.x / weight };
  };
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

/*
 * A posture's reading.
 */
function prepareRead(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IRead {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  return (posture: IAutoMovieMotionHumanPosture): IRead => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return { placed, hull: hullOf(placed.base) };
  };
}

/*
 * A member of a posture family and how far its centre lies past the point.
 */
function preparePoiseSample(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBalance.IPoise,
): (ratio: number) => IPoiseSample {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  return (ratio: number): IPoiseSample => {
    const posture: IAutoMovieMotionHumanPosture = props.posture(ratio);
    const { centre } = place(posture);
    return {
      share: ratio,
      posture,
      distance: AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(centre, props.over),
        props.axis,
      ),
    };
  };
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
function preparePlacedCentre(
  context: IAutoMovieMotionHumanActionContext,
): (
  posture: IAutoMovieMotionHumanPosture,
) => [IAutoMovieVector3, IAutoMovieVector3[]] {
  const place: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IHumanBalanceReadingPlaced = prepareHumanBalanceReadingPlacement(
    context.body,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): [IAutoMovieVector3, IAutoMovieVector3[]] => {
    const placed: IHumanBalanceReadingPlaced = place(posture);
    return [placed.centre, placed.base];
  };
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
    return AutoMovieEngineVector3.prepareLerp(left, right)(0.5);
  const one: IAutoMovieVector3 | undefined = left ?? right;
  return { x: posture.root.x, y: one?.y ?? 0, z: posture.root.z };
}

/*
 * The forces a leaned-into force applies to the body at a second.
 */
function prepareForces(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  before: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => IApplied[] {
  function prepareFrame(
    target: IAutoMovieMotionFrameTarget,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHeld((): ((t: number) => IAutoMovieVector3) => {
      const frame: IHumanFrameReader = prepareHumanFrame(
        context,
        target,
      )(before);
      return (t: number): IAutoMovieVector3 => frame.at(t).position;
    });
  }
  if (force.type === "force") {
    const at: (t: number) => IAutoMovieVector3 = prepareFrame(force.at);
    return (t: number): IApplied[] => [{ force: force.newtons, at: at(t) }];
  }
  if (force.type === "weight") {
    const each: number =
      (force.share *
        context.body.massModel.mass *
        AutoMovieEngineGravity.STANDARD) /
      Math.max(1, force.at.length);
    const frames: ((t: number) => IAutoMovieVector3)[] =
      force.at.map(prepareFrame);
    return (t: number): IApplied[] =>
      frames.map(
        (at: (t: number) => IAutoMovieVector3): IApplied => ({
          force: { x: 0, y: -each, z: 0 },
          at: at(t),
        }),
      );
  }
  const held: (t: number) => IAutoMovieVector3 = prepareFrame(force.through);
  const root: (t: number) => IAutoMovieVector3 = prepareFrame({
    type: "root",
    entity: force.subject,
  });
  const load: (t: number) => number = prepareHeld((): ((t: number) => number) => {
    const weight: number =
      context.performer(force.subject).body.massModel.mass *
      AutoMovieEngineGravity.STANDARD;
    return (): number => weight;
  });
  return (t: number): IApplied[] => {
    const through: IAutoMovieVector3 = held(t);
    const partner: IAutoMovieVector3 = root(t);
    const weight: number = load(t);
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      through,
      partner,
    );
    const drop: number = Math.max(Math.abs(line.y), 1e-3);
    return [
      {
        force: AutoMovieEngineVector3.scale(line, weight / drop),
        at: through,
      },
    ];
  };
}

/*
 * A reader prepared once; what its preparation refuses is refused by each read.
 */
function prepareHeld<Value>(
  prepare: () => (t: number) => Value,
): (t: number) => Value {
  try {
    return prepare();
  } catch (refusal: unknown) {
    return (): never => {
      throw refusal;
    };
  }
}
