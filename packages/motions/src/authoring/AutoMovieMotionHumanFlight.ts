import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanPathError } from "../compose/prepared/prepareHumanPathError";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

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
 * `bounce`, `swing` and `arrest` chain such flights with what launches or
 * stops them: a sprung bed, a rope, a braking line.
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
   *   `apex` or `seconds` when it is not positive (fix: give a positive
   *   value). `reach`: on `apex` when it lies below the rise to `to`,
   *   with `feasible` the heights from that rise up (fix: jump higher, or
   *   aim lower).
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ISolve,
  ): IAutoMovieMotionHumanFlight.ISolved {
    if ((props.apex === undefined) === (props.duration === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "apex",
        value: props.apex ?? null,
        reason:
          "a flight between two points is fixed by its apex or by its time, and exactly one must be given",
        fix: "give either apex or seconds",
      });
    const from: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(
      context,
      { target: props.start },
    )(0).position;
    const to: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
      target: props.end,
    })(0).position;
    const g: number = AutoMovieEngineGravity.STANDARD;
    const rise: number = to.y - from.y;
    let vy: number;
    let duration: number;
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
      duration = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * g * rise))) / g;
    } else {
      duration = props.duration!;
      positive("seconds", duration, "s");
      vy = (rise + (g * duration * duration) / 2) / duration;
    }
    return {
      velocity: {
        x: (to.x - from.x) / duration,
        y: vy,
        z: (to.z - from.z) / duration,
      },
      duration: duration,
    };
  }

  /**
   * The body's ballistic arc from `from` to `to`: the root moves as the
   * flying point does, from its place at take-off along
   * `v τ - g τ² / 2` (τ seconds since `from`), so the root keeps its offset
   * from that point. Without `velocity`, `v` is the projectile's from where
   * the body beneath holds the root at `from` to where it holds it at `to`,
   * so an arc into a hang base's stance, or down onto a landing stance, meets
   * the base exactly. The joints and limb goals stay as the body beneath
   * holds them, and the attitude is the body beneath's at each key. The arc
   * does not turn the body and does not read `momentum`; a turning body flies
   * with `rotate`.
   *
   * The part is one root track over `[from, to]`, keyed at both ends and as
   * closely between as the film's refinement needs. With `land`, it emits
   * `land` at `to`. It reports no defaults.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the take-off velocity, the flying
   *   point, the momentum, gravity and the landing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `to` when it does
   *   not come after `from` (fix: order the instants); on `gravity` when it is
   *   negative (fix: give standard gravity or 0). `reach`: on
   *   `land` when the flying point at `to` misses the landing's height by
   *   more than a centimetre, with `feasible` that height (fix: size the
   *   window from `solve`'s seconds).
   */
  export function arc<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IArc<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    if (end <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: end,
        reason: `the arc ends at ${end.toFixed(3)} s, not after its take-off at ${start.toFixed(3)} s`,
        fix: "end the arc at an instant after its take-off",
      });
    const g: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    if (g < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "gravity",
        value: g,
        reason: "gravity's acceleration must not be negative",
        fix: "give standard gravity, or 0 for a coast",
      });
    // The root at take-off and the take-off velocity, fixed once from the
    // body beneath: the velocity as given, or the projectile's from the root
    // there to where that body holds it at the arc's end.
    const beneath: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context);
    const origin: IAutoMovieVector3 = beneath(start).root;
    const v: IAutoMovieVector3 = props.velocity ?? projected();
    function projected(): IAutoMovieVector3 {
      const last: IAutoMovieVector3 = beneath(end).root;
      const span: number = end - start;
      return {
        x: (last.x - origin.x) / span,
        y: (last.y - origin.y + (g * span * span) / 2) / span,
        z: (last.z - origin.z) / span,
      };
    }
    const displacement: (t: number) => IAutoMovieVector3 = prepareDisplacement(
      start,
      v,
      g,
    );
    const flown: (t: number) => IAutoMovieRigidTransform = prepareFlown(
      origin,
      displacement,
    );
    if (props.land !== undefined) {
      const flying: IAutoMovieVector3 = prepareHumanFrame(
        context,
        props.takeoff ?? { type: "root" },
      )(beneath).at(start).position;
      const height: number = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.land,
      })(end).position.y;
      const reached: number = flying.y + displacement(end).y;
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
    }
    // The parabola is keyed as closely as the film's refinement needs; the
    // attitude is the body beneath's, read at each key.
    const times: readonly number[] = placeHumanKeys({
      times: [start, end],
      error: (keys: readonly number[]): ((t: number) => number) =>
        prepareHumanPathError(flown, keys),
    });
    const kinds: readonly ("stop" | "pass")[] = times.map(
      (_time: number, i: number): "stop" | "pass" =>
        i === 0 || i === times.length - 1 ? "stop" : "pass",
    );
    const duration: number = props.phases.end;
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          from: start,
          to: end,
          position: times.map(
            (
              time: number,
              i: number,
            ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type: kinds[i]!,
              time,
              value: flown(time).position,
            }),
          ),
          rotation: times.map(
            (
              time: number,
              i: number,
            ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type: kinds[i]!,
              time,
              value: humanPostureHeading(beneath(time)),
            }),
          ),
        }),
      ],
      events:
        props.land === undefined
          ? []
          : [{ name: "land", ratio: end / duration }],
      flights: props.momentum === undefined ? 0 : 1,
    });
  }

  /**
   * Time a trampoline bout before authoring its phases: each flight's
   * take-off, apex and touchdown second and its apex height.
   *
   * Use it to size `bounce`'s window (`to` at least `seconds` after `from`)
   * and to name instants on the flights. It is pure and places nothing.
   *
   * The first flight rises `push` from a standing push. Each later apex is
   * `min(apex, keep · previous + push)`. On each contact the bed deflects by
   * the positive root `x` of `m g (h + x) = K1 x² / 2 + K3 x⁴ / 4` for a fall
   * from height `h`, and the contact lasts while the feet ride the bed down
   * and back up. Between contacts the body flies a drag-free parabola. Skill
   * and seed change nothing.
   *
   * Source: the trampoline bed as a stiffening spring (Jaques 2008, "The
   * mechanics of the contact phase in trampolining").
   *
   * @param context The occurrence's context; its body sets the mass.
   * @param props The bed, its spring and the bouncing.
   * @returns The bout's timing, seconds from its start.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `keep` outside (0,
   *   1], on `push` or `stiffness.linear` not positive, on `stiffness.cubic`
   *   negative, or on `count` not a whole number of at least 1 (fix: give a
   *   value in the stated range); `parameter` on `apex` above
   *   `push / (1 - keep)`, with `feasible` the heights up to it (fix: lower the
   *   apex, or raise `keep` or `push`).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function bounced(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBed,
  ): IAutoMovieMotionHumanFlight.IBounced {
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.bounced", [
      context,
      props,
    ]);
  }

  /**
   * Bounce on a trampoline: repeated flights from the bed, building to the
   * apex, then a last landing absorbed into a stand on the bed.
   *
   * Use it for any bouncing on a sprung bed. Size its window with `bounced`.
   * For one jump off the floor, use `arc`. The body enters standing on the bed.
   *
   * The flights and contacts follow `bounced`. On each contact both feet stay
   * on the bed, which sinks and rises under them on a quarter sine each way,
   * meeting the landing and take-off speeds. Each flight carries the root on
   * the parabola `arc` writes. The joints keep the posture before the bout;
   * compose arm and leg shapes as other parts.
   *
   * Result: a part on the root over `[from, to]`, with a plant window per foot
   * on the bed over each contact and the events `takeoff{k}`, `apex{k}` and
   * `touchdown{k}` for each flight k from 0. It reports no defaults. Skill and
   * seed change nothing.
   *
   * Source: Jaques 2008 for the bed; ballistic flight in closed form (Hay
   * 1993).
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the bed and the bouncing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `bounced`'s refusals; `parameter` on
   *   `to` when the window is shorter than `bounced`'s `seconds` (fix: end the
   *   window later, or bounce fewer times).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function bounce<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBounce<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.bounce", [
      context,
      props,
    ]);
  }

  /**
   * Time a rope swing before authoring its phases: when the hands let go and
   * when the feet land.
   *
   * Use it to name `swing`'s `release` and `to`. It is pure and places
   * nothing.
   *
   * The body swings as a pendulum of radius `R`, the anchor to the hips at
   * take-off: `θ(t) = θ0 cos(ω t)` with `ω = sqrt(g / R)`. The release is the
   * second on the forward half swing whose drag-free flight brings the hips,
   * at standing height over the landing, nearest the landing's origin. Skill
   * and seed change nothing.
   *
   * Source: the simple pendulum and drag-free projectile motion in closed
   * form.
   *
   * @param context The occurrence's context; its body sets the hips.
   * @param props The anchor and the landing.
   * @returns The swing's timing, seconds from the take-off.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `landing` when no release
   *   lands within the film's contact tolerance of the landing, with
   *   `feasible` the landing distances the swing reaches (fix: move the
   *   landing into that range, or lengthen the rope).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function swung(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IPendulum,
  ): IAutoMovieMotionHumanFlight.ISwung {
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.swung", [
      context,
      props,
    ]);
  }

  /**
   * Swing on a rope and let go onto a landing: take off holding the rope,
   * swing under its anchor, release, fly and land into a stand.
   *
   * Use it for a rope or vine swing across a gap. Name `release` and `to` from
   * `swung`. For a hang that does not swing, use
   * `AutoMovieMotionHumanBase.hang`.
   *
   * Both hands grip the rope where it reaches them at take-off and hold it
   * until `release`. The body swings as `swung` describes, then flies the
   * parabola `arc` writes, and the landing is absorbed into a stand.
   *
   * Result: a part on the root and both arms over `[from, to]`, with a grip
   * window per hand on the rope until `release`, a plant window per foot from
   * the touchdown, and the events `takeoff`, `release` and `touchdown`. It
   * reports no defaults. Skill and seed change nothing.
   *
   * Source: as `swung`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the instants, the anchor, the rope and the
   *   landing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `rope` when the rope
   *   cannot reach the hands at take-off (fix: start nearer the rope);
   *   `swung`'s refusal on `landing`; `parameter` on `release` or `to` when the
   *   instants are out of order (fix: order them as `swung` times them).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function swing<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ISwing<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.swing", [
      context,
      props,
    ]);
  }

  /**
   * Fall and be caught by a wire or line: a free fall, a braking to rest, a
   * hold, then a lowering to the floor.
   *
   * Use it for a stunt fall on a wire, or a fall stopped by a safety line. For
   * a fall to the floor with no line, use `arc` and a landing.
   *
   * The root falls free for `drop` and reaches `v = sqrt(2 g drop)`. It then
   * brakes uniformly to rest at `stop` above the floor, hangs for `hold`
   * seconds and is lowered to the floor on a minimum-jerk profile, the feet
   * landing at `to`. The joints keep the posture before the fall.
   *
   * Result: a part on the root over `[from, to]`, with the events `caught`
   * (the line takes the body), `stopped` and `land`, and a plant window per
   * foot from `land`. It reports no defaults. Skill and seed change nothing.
   *
   * Source: uniformly accelerated motion in closed form; the minimum-jerk
   * profile (Flash and Hogan 1985).
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the drop, the stop, the braking bound
   *   and the hold.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `drop` not positive
   *   or on `stop` negative (fix: give a value in range); `parameter` on `stop`
   *   when no room is left above it after the drop, with `feasible` the stops
   *   that leave room (fix: drop less, stop lower, or raise the body first);
   *   `parameter` on `deceleration` when stopping within the room needs more
   *   than the bound (fix: drop less, stop lower, or allow a harder stop);
   *   `parameter` on `to` when the window is shorter than the fall, the
   *   braking and the hold (fix: end the window later).
   * @todo Not implemented: the call throws until its body lands.
   */
  export function arrest<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IArrest<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.arrest", [
      context,
      props,
    ]);
  }

  /**
   * Crouch, push off and leave the ground at a given velocity, from one foot or
   * both.
   *
   * Take the velocity from `solve`, then fly with `arc` or `rotate` and end with
   * `land`. For leaving a moving seat use `leap`.
   *
   * The pushing feet stay planted until they roll off the toes at `at`. The hips,
   * knees and ankles extend together and reach the velocity exactly then.
   *
   * Cases: a vertical or broad jump (`both`); a hurdle, long jump or lay-up
   * (one foot); a kip or drop from a hang needs none.
   *
   * Result: every channel over `[from, at]`; a plant per pushing foot; an event
   * `takeoff`. It ends `airborne`. It reports no defaults. Skill and seed change
   * nothing.
   *
   * Modeled on Cheetah-Software `c71c5a1`, `FSM_State_BackFlip.cpp`: a keyed push to
   * a take-off velocity.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, feet, velocity, depth and arms.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `feet` not planted: stand on
   *   them first; `parameter` on `velocity` beyond the push, with the feasible
   *   range: jump lower or push longer; `parameter` on `depth` outside 0 to 130
   *   degrees: give one inside.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function takeoff<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionAirborneTakeoff.solve and AutoMovieEngineMotionKeyChannels.prepare.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.takeoff", [
      context,
      props,
    ]);
  }

  /**
   * Touch down on one foot or both and absorb the landing into a stand.
   *
   * Use it after `arc`, `rotate` or `leap`. For a landing on the back, side or
   * hands use `impact`.
   *
   * The feet meet their targets at the flight's velocity. The hips sink by the
   * depth that stops the body and rise to a stand by `to`.
   *
   * Result: every channel over `[at, to]`; a plant per foot from its touch; events
   * `touchdown` and `stood`. It ends `standing`. It reports no defaults. Skill and
   * seed change nothing.
   *
   * Modeled on Cheetah-Software `c71c5a1`, `FSM_State_BackFlip.cpp`: the landing
   * after a flip.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, feet, targets and depth.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` when not entered
   *   airborne: fly first; `reach` on `target` beyond the legs at `at`: move it
   *   under the flight's end; `parameter` on `to` too soon to stop, with the
   *   earliest second: end it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function land<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionOscillator and AutoMovieEngineMotionKeyChannels.prepare.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.land", [
      context,
      props,
    ]);
  }

  /**
   * Fly with somersaults and twists: leave, close into a shape, open and touch.
   *
   * Read the seconds and momentum from `measureRotate`. Use it for saltos,
   * handsprings, dives and skating jumps. For a flight that does not turn use
   * `arc`.
   *
   * The centre of mass rides its parabola and the body's angular momentum stays
   * constant, so a tighter shape turns faster. A twist comes from the tilt the
   * arms set as they close.
   *
   * Cases: a salto (1 somersault); a back handspring (-1, then hands on
   * `AutoMovieMotionHumanBase.support`); a cartwheel flight (`sagittal`); a
   * figure-skating jump (twists alone); a high jump (`arch`); a platform dive
   * (`pike`).
   *
   * Result: every channel over `[from, to]`; no contact window; events `closed`,
   * `apex` and `opened`. It ends `airborne`. It reports no defaults. Skill and
   * seed change nothing.
   *
   * Modeled on bullet3 `d3afe76`, `btRigidBody.cpp`: gyroscopic free rotation.
   * Source: Yeadon 1990 (aerial twist by tilt); no open source solves a take-off
   * for a twisting somersault.
   *
   * @param context The occurrence's context.
   * @param props The phases, turns, shape, velocity, instants and landing.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `somersaults` beyond the
   *   flight's time, with the feasible range: turn less or fly longer; `parameter`
   *   on `to` off the flight's landing: take the seconds from `measureRotate`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function rotate<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IRotate<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionAirborneTakeoff.solve and AutoMovieEngineMotionAirborneRotation.integrate.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.rotate", [
      context,
      props,
    ]);
  }

  /**
   * Read a turning flight's seconds, angular momentum and apex for this body.
   *
   * Use it to time the phases `rotate` takes and to check that a take-off can give
   * the momentum. Skill and seed change nothing.
   *
   * Modeled on bullet3 `d3afe76`, `btRigidBody.cpp`. Source: Yeadon 1990.
   *
   * @param context The occurrence's context.
   * @param props The turns, shape, velocity and landing.
   * @returns The measure, or why it cannot be taken: `parameter` on `somersaults`
   *   or `twists` beyond the flight's time, or `reach` on `land` off its path.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureRotate(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureRotate,
  ): IAutoMovieMotionHumanFlight.IRotateMeasure {
    // Calls AutoMovieEngineMotionAirborneTakeoff.solve.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.measureRotate", [
      context,
      props,
    ]);
  }

  /**
   * Fall through air toward terminal speed, open a canopy and land.
   *
   * Read the seconds from `measureFall`. Use it for skydives, base jumps and high
   * falls. For a short jump use `arc`; for a fall on a line use `arrest` or
   * `tether`.
   *
   * The speed follows `dv/dt = g − ρ Cd A v² / 2m`. The canopy's drag area grows over
   * its inflation and slows the body to its own terminal speed. `keys` shape the
   * body throughout.
   *
   * Cases: a skydive (`canopy`); a base jump (`canopy` opened low); a stunt
   * high fall (none); a squirrel suit (a larger `drag`).
   *
   * Result: every channel over `[from, to]`; no contact window; events `opened`,
   * `inflated` and `touchdown`. It ends `airborne`; add `land`. It reports no
   * defaults. Skill and seed change nothing.
   *
   * Modeled on RocketPy `9bd6ad3`, `rocketpy/rocket/parachute.py`: drag area,
   * trigger height and inflation.
   *
   * @param context The occurrence's context.
   * @param props The phases, drag, canopy, landing, instants and postures.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `drag` not positive: give
   *   a positive one; `parameter` on `canopy.height` above the exit: open lower;
   *   `parameter` on `open` or `to` off the fall's own seconds: take them from
   *   `measureFall`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function fall<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IFall<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionBallistic.dragCoast.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.fall", [
      context,
      props,
    ]);
  }

  /**
   * Read a long fall's opening and landing seconds, its terminal speed and its
   * landing speed.
   *
   * Use it to time the phases `fall` takes. Skill and seed change nothing.
   *
   * Modeled on RocketPy `9bd6ad3`, `rocketpy/simulation/flight.py`.
   *
   * @param context The occurrence's context.
   * @param props The drag, canopy and landing.
   * @returns The measure, or why it cannot be taken: `parameter` on `drag` or
   *   `canopy.height`, or `reach` on `land` off the fall's path.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureFall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
  ): IAutoMovieMotionHumanFlight.IFallMeasure {
    // Calls AutoMovieEngineMotionBallistic.dragCoast.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.measureFall", [
      context,
      props,
    ]);
  }

  /**
   * Read when a cord goes taut, when the body is lowest, and the drop.
   *
   * Use it to time `tether`. Skill and seed change nothing.
   *
   * Modeled on MuJoCo `da8449a`, `src/engine/engine_passive.c`.
   *
   * @param context The occurrence's context.
   * @param props The anchor and the cord.
   * @returns The measure, or why it cannot be taken: `parameter` on `length` or
   *   `stiffness`, or `reach` on `anchor` when the body passes the ground.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureTether(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureTether,
  ): IAutoMovieMotionHumanFlight.ITetherMeasure {
    // Calls AutoMovieEngineMotionOscillator.peak.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.measureTether", [
      context,
      props,
    ]);
  }

  /**
   * Launch a body by an impulse or at a velocity, and land it on one of its parts.
   *
   * Use it for a vehicle's hit, a blast, a throw's victim, a dive to the floor or
   * a stunt fall. Follow it with `AutoMovieMotionHumanBase.tumble` or `slide`. For
   * a landing on the feet alone use `land`.
   *
   * An impulse J moves the body at `J / m` and turns it when it acts off centre.
   * The centre of mass then rides its parabola to the surface, and the landing
   * part gives until the body rests or rolls on.
   *
   * Cases: a vehicle's hit (`impulse`, `back`); a judo throw's victim
   * (`velocity`, `back`); a dive to the floor (`velocity`, `hands`); a window
   * crash (`velocity`, `front`).
   *
   * Result: every channel over `[from, to]`; a contact window on the landing part
   * from `at`; events `launched` and `landed`. It ends `lying`, `crouched` or
   * `standing` by the part. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Ragdoll/Ragdoll.h`: an impulse,
   * then pose tracking.
   *
   * @param context The occurrence's context.
   * @param props The phases, launch, instants, landing part, surface and postures.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` off the flight's
   *   landing, with that second: move the instant; `reach` on `target` off the
   *   flight's path: aim the launch at it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function impact<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IImpact<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionBallistic.prepare, AutoMovieEngineMotionAirborneRotation and the powered ragdoll window.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.impact", [
      context,
      props,
    ]);
  }

  /**
   * Leave a moving support at its own velocity, fly and land standing.
   *
   * Read the landing from `measureLeap`. Use it to jump from a swing, a horse or a
   * moving vehicle. For leaving fixed ground use `takeoff`.
   *
   * The body keeps the seat's velocity at `from`, adds `push` and rides the
   * parabola. It lands on both feet and absorbs into a stand by `to`.
   *
   * Cases: a leap from a swing; a dismount from a galloping horse; a jump from
   * a moving vehicle.
   *
   * Result: every channel over `[from, to]`; a plant per foot from `at`; events
   * `left`, `touchdown` and `stood`. It ends `standing`. It reports no defaults.
   * Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Character/CharacterBase.h`:
   * ground velocity at a jump.
   *
   * @param context The occurrence's context.
   * @param props The phases, seat, push and instants.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `seat` the body is not on: ride
   *   it first; `parameter` on `at` off the leap's landing: take it from
   *   `measureLeap`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function leap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILeap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionBallistic.prepare.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.leap", [
      context,
      props,
    ]);
  }

  /**
   * Read a leap's flight seconds, its release velocity and its landing point.
   *
   * Use it to time `leap` and to choose the instant that lands where the story
   * needs. Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Character/CharacterBase.h`.
   *
   * @param context The occurrence's context.
   * @param props The seat, the second it is left and the push.
   * @returns The measure, or why it cannot be taken: `base` on `seat` when no
   *   ground lies under the flight.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureLeap(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureLeap,
  ): IAutoMovieMotionHumanFlight.ILeapMeasure {
    // Calls AutoMovieEngineMotionBallistic.prepare.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.measureLeap", [
      context,
      props,
    ]);
  }

  /**
   * Fall on an elastic cord and oscillate under it, as in a bungee jump.
   *
   * Read the lowest point from `measureTether`. For a stop at a chosen height use
   * `arrest`; for a rope that does not stretch use `swing`.
   *
   * The body falls free until the cord is taut, then oscillates on it as a damped
   * spring that never pushes.
   *
   * Cases: a bungee jump; a trampoline harness.
   *
   * Result: the root over `[from, to]`; no contact window; events `taut`, `lowest`
   * and `rebound`. It ends `airborne`. It reports no defaults. Skill and seed
   * change nothing.
   *
   * Modeled on MuJoCo `da8449a`, `src/engine/engine_passive.c`: a tendon spring with
   * slack.
   *
   * @param context The occurrence's context.
   * @param props The phases, anchor, cord, window and velocity.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `length` or `stiffness`
   *   not positive: give a positive one; `reach` on `anchor` when the lowest point
   *   passes the ground, with the greatest length: shorten or stiffen the cord.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function tether<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITether<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionBallistic.prepare and AutoMovieEngineMotionOscillator.
    return pendingAuthoringMember("AutoMovieMotionHumanFlight.tether", [
      context,
      props,
    ]);
  }
}

/*
 * The rotation the arc's parabola is measured with when its keys are
 * placed: none, since the attitude is read from the body beneath at each key.
 */
const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * How far the flying point may come down from the landing's height when the
 * arc ends, metres: a centimetre, the order of a sole's compression on
 * touchdown.
 */
const LAND_TOLERANCE: number = 0.01;

/*
 * A projectile's displacement since its take-off.
 */
function prepareDisplacement(
  start: number,
  v: IAutoMovieVector3,
  g: number,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 => {
    const tau: number = t - start;
    return {
      x: v.x * tau,
      y: v.y * tau - (g * tau * tau) / 2,
      z: v.z * tau,
    };
  };
}

/*
 * The flying root from its place at take-off.
 */
function prepareFlown(
  origin: IAutoMovieVector3,
  displacement: (t: number) => IAutoMovieVector3,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(origin, displacement(t)),
    rotation: STILL,
  });
}

/*
 * Refuse a value that is not positive.
 */
function positive(axis: string, value: number, unit: string): void {
  if (value > 0) return;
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
    reason: `the flight's ${axis} must be positive`,
    fix: `give a positive ${axis}`,
  });
}
