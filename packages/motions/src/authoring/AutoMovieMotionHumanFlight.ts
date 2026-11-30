import { AutoMovieEngineGravity, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

/**
 * Moves the body through the air under gravity alone: a jump's rise and
 * fall, a dunk's flight to the rim, a drop from a hang, a dive's entry.
 *
 * Airborne, gravity is the only external force, so the centre of mass rides
 * a parabola fixed by its take-off velocity, `p(t) = p0 + v t - g t² / 2`, and
 * the whole-body angular momentum about it is conserved (Hay 1993, The
 * Biomechanics of Sports Techniques, ch. 2; Yeadon 1990, J Biomech 23:59).
 * Both are closed forms, so nothing is simulated: `solve` finds the take-off
 * velocity of a flight between two points, and `arc` moves the root along
 * the parabola. A turning flight hands its momentum to the performance,
 * which turns the body about its centre of mass
 * (`AutoMovieEngineMotionAirborneRotation`); this owner writes no rotation.
 *
 * Use it for any phase where nothing supports the body. A body carried off
 * its feet by a partner or keyed through a fall it does not fly is
 * `AutoMovieMotionHumanPose.root`'s; a hang on hand holds is
 * `AutoMovieMotionHumanBase.hang`'s, which an arc may end into.
 *
 * Skill and seed change nothing here: a jump's height and a flight's time are
 * the law's, read through `AutoMovieMotionHumanVariation` before they reach
 * `solve`.
 */
export namespace AutoMovieMotionHumanFlight {
  /**
   * The take-off velocity of a ballistic flight from one point to another,
   * given its apex or its time.
   *
   * With `apex`, the vertical take-off speed is `sqrt(2 g apex)` and the time
   * is the later root of the height equation at `to`; with `seconds`, the
   * vertical speed is `(Δy + g T² / 2) / T`. Either way the horizontal speed
   * covers the horizontal distance in that time. Both points are read at the
   * action's start.
   *
   * @param context The occurrence's context.
   * @param props The two points and the apex or the time.
   * @returns The take-off velocity and the flight's seconds.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `apex` when neither
   *   or both of `apex` and `seconds` are given (fix: give exactly one); on
   *   `apex` or `seconds` when it is not positive and finite (fix: give a
   *   positive value). `reach`: on `apex` when it lies below the rise to `to`,
   *   with `feasible` the heights from that rise up (fix: jump higher, or
   *   aim lower).
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ISolve,
  ): IAutoMovieMotionHumanFlight.ISolved {
    if ((props.apex === undefined) === (props.seconds === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "apex",
        value: props.apex ?? null,
        reason: "a flight between two points is fixed by its apex or by its time, and exactly one must be given",
        fix: "give either apex or seconds",
      });
    const from: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: props.from,
      seconds: 0,
    }).position;
    const to: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: props.to,
      seconds: 0,
    }).position;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const rise: number = to.y - from.y;
    let vy: number;
    let seconds: number;
    if (props.apex !== undefined) {
      positive("apex", props.apex, "m");
      if (props.apex < rise)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "apex",
          value: props.apex,
          feasible: {
            kind: "range",
            minimum: rise,
            maximum: null,
            unit: "m",
          },
          reason: `the arrival lies ${rise.toFixed(3)} m above the take-off, higher than the ${props.apex.toFixed(3)} m apex`,
          fix: "jump higher, or aim lower",
        });
      vy = Math.sqrt(2 * g * props.apex);
      seconds = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * g * rise))) / g;
    } else {
      seconds = props.seconds!;
      positive("seconds", seconds, "s");
      vy = (rise + (g * seconds * seconds) / 2) / seconds;
    }
    return {
      velocity: {
        x: (to.x - from.x) / seconds,
        y: vy,
        z: (to.z - from.z) / seconds,
      },
      seconds,
    };
  }

  /**
   * The body's ballistic arc from `from` to `to`: the root moves as the
   * flying point does, from its place at take-off along
   * `v τ - g τ² / 2` (τ seconds since `from`), so the root keeps its offset
   * from that point. Without `velocity`, `v` is the projectile's from where
   * the posture before the arc holds the root at `from` to where it holds it
   * at `to`, so an arc into a hang base's stance, or down onto a landing
   * stance, meets the base exactly. The joints, limb goals and attitude stay
   * as the posture before it holds them; with `momentum`, the performance
   * turns the body.
   *
   * The part is a primitive on the root over `[from, to]`. With `momentum`,
   * it carries the plan's `flight` record over the same window, which the act
   * reports; one part of an act at most may carry one, so a rise, a hang and
   * a drop compose as two arcs around a hang base with at most one turning.
   * With `land`, it emits `land` at `to`. It reports no defaults.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the take-off velocity, the flying
   *   point, the momentum, gravity and the landing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `to` when it does
   *   not come after `from` (fix: order the instants); on `gravity` when it is
   *   negative or not finite (fix: give standard gravity or 0); on a velocity
   *   component that is not finite (fix: solve it with `solve`). `reach`: on
   *   `land` when the flying point at `to` misses the landing's height by
   *   more than a centimetre, with `feasible` that height (fix: size the
   *   window from `solve`'s seconds).
   */
  export function arc<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IArc<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to,
        reason: `the arc ends at ${to.toFixed(3)} s, not after its take-off at ${from.toFixed(3)} s`,
        fix: "end the arc at an instant after its take-off",
      });
    const g: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    if (!(Number.isFinite(g) && g >= 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "gravity",
        value: g,
        reason: "gravity's acceleration must be finite and not negative",
        fix: "give standard gravity, or 0 for a coast",
      });
    if (props.velocity !== undefined)
      for (const axis of ["x", "y", "z"] as const)
        if (!Number.isFinite(props.velocity[axis]))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `velocity.${axis}`,
            value: props.velocity[axis],
            reason: "a take-off velocity must be finite",
            fix: "solve the velocity with AutoMovieMotionHumanFlight.solve",
          });
    // The root at take-off and the take-off velocity, fixed once from the
    // posture before the arc: the velocity as given, or the projectile's
    // from the root there to where that posture holds it at the arc's end.
    // Each preparation reads the posture before afresh, so a re-prepared base
    // (after the performance commits weapon stops) moves the arc with it.
    let origin: IAutoMovieVector3 | undefined;
    let v: IAutoMovieVector3 | undefined = props.velocity;
    function settle(before: IAutoMovieMotionHumanPrimitive.Reader): void {
      const start: IAutoMovieVector3 = before(from, ROOT).root;
      origin = start;
      if (props.velocity !== undefined) return;
      const end: IAutoMovieVector3 = before(to, ROOT).root;
      const span: number = to - from;
      v = {
        x: (end.x - start.x) / span,
        y: (end.y - start.y + (g * span * span) / 2) / span,
        z: (end.z - start.z) / span,
      };
    }
    function displacement(seconds: number): IAutoMovieVector3 {
      const tau: number = seconds - from;
      return {
        x: v!.x * tau,
        y: v!.y * tau - (g * tau * tau) / 2,
        z: v!.z * tau,
      };
    }
    const primitive: IAutoMovieMotionHumanPrimitive = {
      channels: ROOT,
      from,
      to,
      prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
        settle(before);
        if (props.land === undefined) return;
        const flying: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(
          context,
          {
            target: props.takeoff ?? { type: "root" },
            seconds: from,
            before: (seconds: number): IAutoMovieMotionHumanPosture =>
              before(seconds),
          },
        ).position;
        const height: number = AutoMovieMotionHumanFrame.at(context, {
          target: props.land,
          seconds: to,
        }).position.y;
        const reached: number = flying.y + displacement(to).y;
        if (Math.abs(reached - height) > LAND_TOLERANCE)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "land",
            value: reached,
            feasible: {
              kind: "range",
              minimum: height - LAND_TOLERANCE,
              maximum: height + LAND_TOLERANCE,
              unit: "m",
            },
            reason: `the flying point comes down at ${reached.toFixed(3)} m when the arc ends, not on the landing at ${height.toFixed(3)} m`,
            fix: "size the arc's window from AutoMovieMotionHumanFlight.solve's seconds",
          });
      },
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        before?: IAutoMovieMotionHumanPrimitive.Reader,
      ): IAutoMovieMotionHumanPosture => {
        if (origin === undefined) {
          if (before !== undefined) settle(before);
          else if (v !== undefined) origin = posture.root;
          else return posture;
        }
        return {
          ...posture,
          root: AutoMovieEngineVector3.add(origin!, displacement(seconds)),
        };
      },
    };
    const duration: number = props.phases.duration;
    return {
      primitives: [primitive],
      modifiers: [],
      events:
        props.land === undefined ? [] : [{ name: "land", share: to / duration }],
      claims: [],
      defaults: [],
      leans: [],
      attachments: [],
      ...(props.momentum === undefined
        ? {}
        : {
            flight: {
              from: from / duration,
              to: to / duration,
              momentum: props.momentum,
            },
          }),
    };
  }
}

/*
 * The channel an arc writes: the root's place.
 */
const ROOT: readonly ["root"] = ["root"];

/*
 * How far the flying point may come down from the landing's height when the
 * arc ends, metres: a centimetre, the order of a sole's compression on
 * touchdown.
 */
const LAND_TOLERANCE: number = 0.01;

/*
 * Refuse a value that is not positive and finite.
 */
function positive(axis: string, value: number, unit: string): void {
  if (Number.isFinite(value) && value > 0) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    feasible: {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit,
      open: "minimum",
    },
    reason: `the flight's ${axis} must be positive and finite`,
    fix: `give a positive ${axis}`,
  });
}
