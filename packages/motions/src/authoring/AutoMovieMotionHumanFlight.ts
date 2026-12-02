import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import { prepareHumanCurve } from "../compose/prepared/prepareHumanCurve";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../perform/internal/readPreparedRotation";
import { prepareAssembleHumanPosture } from "../posture/internal/assembleHumanPosture";
import { prepareHumanPostureRawTranslated } from "../posture/internal/humanPostureRawTranslated";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import type { IHumanPoseBones } from "../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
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
   * Prepare a hands-first crossing of a horizontal water plane.
   *
   * The hips fly from the takeoff key. The lower wrist in the entry key
   * fixes the descending root of that flight's plane equation. Author the
   * approach to keep both wrists above water before that second and bring
   * its joint rates to zero at entry. This gives the wrist the hips' rate.
   *
   * The descending root comes from AutoMovie's aquatic departure at
   * `2fe34f097cb399e9fd888cf1e5ec4eeb7f0d7345`, `AquaticDive.departure`.
   * The position and rate are the uniform-gravity equations in
   * [OpenStax University Physics Volume 1, §4.3](https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion).
   *
   * Preparation binds the support once and reads two joint keys. Each
   * `hipsAt` sample evaluates a constant-cost parabola.
   *
   * @param context The occurrence with both feet planted on the launch support.
   * @param props The support, water plane, keys and release conditions.
   * @returns The placed entry, event, launch contacts and airborne hips reader.
   * @throws {AutoMovieMotionHumanRefusal} When the support, keys or crossing
   *   fall outside the hands-first flight model.
   */
  export function prepareWaterEntry(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IWaterEntry,
  ): IAutoMovieMotionHumanFlight.IWaterEntryPrepared {
    const { body, entry } = context;
    const { support, water, release, takeoff, shape } = props;
    const velocity: IAutoMovieVector3 = { ...props.velocity };
    const ankleHeight: number =
      (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2 -
      body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y;
    const height: number = waterEntrySupport(context, support);
    if (
      !entry.feet.left.planted ||
      !entry.feet.right.planted ||
      entry.posture.root.y <= water ||
      height <= water ||
      Math.abs(ankleHeight - height) > AutoMovieEngineFilmTolerance.SITE
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: entry.base.kind,
        feasible: { kind: "alternatives", values: ["standing"] },
        reason:
          "a dive leaves a level support above water from two planted feet",
        fix: "stage both feet on the declared launch support above water",
      });
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    positive("gravity", gravity, "m/s²");
    if (release < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "release",
        value: release,
        reason: "the feet cannot leave before the action starts",
        fix: "give a release at or after zero seconds",
      });
    if (
      Object.values(takeoff.limbs).some((goal) => goal !== undefined) ||
      Object.values(shape.limbs).some((goal) => goal !== undefined)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "shape",
        value: "limb goal",
        reason: "the ballistic keys move with the hips after the feet leave",
        fix: "key the release and entry limbs with direct joint angles",
      });

    const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
      prepareAssembleHumanPosture(body);
    const launchAt: IHumanPoseBones = preparePoseBones(body, [
      "hips",
      "leftHand",
      "rightHand",
    ]);
    const shapeAt: IHumanPoseBones = preparePoseBones(body, [
      "hips",
      "leftHand",
      "rightHand",
      "head",
      "leftFoot",
      "rightFoot",
    ]);
    const origin: IAutoMovieResolvedBones = launchAt(assemble(takeoff).pose);
    const markers: IAutoMovieResolvedBones = shapeAt(assemble(shape).pose);
    const launchHips: IAutoMovieVector3 =
      origin[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const shapeHips: IAutoMovieVector3 =
      markers[AutoMovieEngineBoneIndex.hips]!.worldPosition;
    const left: IAutoMovieVector3 =
      markers[AutoMovieEngineBoneIndex.leftHand]!.worldPosition;
    const right: IAutoMovieVector3 =
      markers[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
    const hand: IAutoMovieMotionHumanFlight.IWaterEntryPrepared["hand"] =
      left.y <= right.y ? "leftHand" : "rightHand";
    const wrist: IAutoMovieVector3 = hand === "leftHand" ? left : right;
    if (
      Math.min(
        origin[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.y,
        origin[AutoMovieEngineBoneIndex.rightHand]!.worldPosition.y,
      ) <= water ||
      wrist.y >= Math.min(
        markers[AutoMovieEngineBoneIndex.head]!.worldPosition.y,
        markers[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.y,
        markers[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.y,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "shape",
        value: hand,
        reason:
          "both wrists leave dry and a wrist must lead the head and feet into water",
        fix: "key a dry takeoff and a hands-first entry posture",
      });
    const drop: number = launchHips.y + (wrist.y - shapeHips.y) - water;
    const apex: number = AutoMovieMotionHumanRefusal.Bound.above(
      "launch apex above entry plane",
      drop + (velocity.y * velocity.y) / (2 * gravity),
      0,
      "m",
    );
    const speed: number = Math.sqrt(2 * gravity * apex);
    const duration: number = AutoMovieMotionHumanRefusal.Bound.above(
      "water entry after release",
      velocity.y < 0 && drop > 0
        ? (2 * drop) / (speed - velocity.y)
        : (velocity.y + speed) / gravity,
      0,
      "s",
    );
    const time: number = release + duration;
    const displacement: (time: number) => IAutoMovieVector3 =
      prepareDisplacement(release, velocity, gravity);
    function hipsAt(at: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(launchHips, displacement(at));
    }
    const hips: IAutoMovieVector3 = hipsAt(time);
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      hips,
      shapeHips,
    );
    const contacts: readonly IAutoMovieMotionHumanContactWindow[] = (
      ["leftFoot", "rightFoot"] as const
    ).map(
      (part): IAutoMovieMotionHumanContactWindow => ({
        part,
        kind: "plant",
        start: 0,
        end: release / time,
        support,
      }),
    );
    return {
      time,
      bracket: { start: time, end: time },
      posture: prepareHumanPostureRawTranslated(shape)(
        AutoMovieEngineVector3.add(shape.root, delta),
      ),
      hand,
      point: AutoMovieEngineVector3.add(wrist, delta),
      hips,
      velocity: { x: velocity.x, y: -speed, z: velocity.z },
      event: { name: "waterEntry", ratio: 1 },
      contacts,
      hipsAt,
    };
  }

  /**
   * The take-off velocity of a ballistic flight from one point to another,
   * given its apex or its time.
   *
   * With `apex`, the vertical take-off speed is `sqrt(2 g apex)` and the time
   * is the later root of the height equation at `end`. With `duration`, the
   * vertical speed is `(Δy + g T² / 2) / T`. Either way the horizontal speed
   * covers the horizontal distance in that time. Both points are read at the
   * action's start.
   *
   * @param context The occurrence's context.
   * @param props The two points and the apex or the time.
   * @returns The take-off velocity and the flight's seconds.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `apex` when neither
   *   or both of `apex` and `duration` are given (fix: give exactly one); on
   *   `apex` or `seconds` when it is not positive (fix: give a positive
   *   value). `reach`: on `apex` when it lies below the rise to `end`,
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
        fix: "give either apex or duration",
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
      duration = (vy + Math.sqrt(2 * g * (props.apex - rise))) / g;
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
      duration,
    };
  }

  /**
   * The body's ballistic arc from `start` to `end`: the root moves as the
   * flying point does, from its place at take-off along
   * `v τ - g τ² / 2` (τ seconds since `start`), so the root keeps its offset
   * from that point. Without `velocity`, `v` is the projectile's from where
   * the body beneath holds the root at `start` to where it holds it at `end`,
   * so an arc into a hang base's stance, or down onto a landing stance, meets
   * the base exactly. The joints and limb goals stay as the body beneath
   * holds them. The arc records a flight when `momentum` is supplied. Use
   * `rotate` to author a turn during flight.
   *
   * The part is one root track over `[start, end)`. Its position is the
   * constant-gravity polynomial, with the flight's rates at both ends.
   * Attitude keys include the underlying root track boundaries and the known
   * rotation and weight keys within their active windows. The terminal key
   * reads the incoming side at `end`. The fit checks angular error at the
   * quarter, half and three-quarter points of each span. An opaque posture
   * reader can vary between those checks. With `land`, the part emits `land`
   * at `end`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the take-off velocity, the flying
   *   point, the momentum, gravity and the landing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `to` when it does
   *   not come after `start` (fix: order the instants); on `gravity` when it is
   *   negative (fix: give standard gravity or 0). `reach`: on
   *   `land` when the flying point at `end` misses the landing's height by
   *   more than a centimetre, with `feasible` that height (fix: size the
   *   window from `solve`'s duration). `parameter` on `to` when an attitude
   *   probe still exceeds the film's angular bound at the finest spacing.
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
    const takeoff: IAutoMovieMotionHumanPosture = beneath(start);
    const origin: IAutoMovieVector3 = takeoff.root;
    const span: number = end - start;
    const halfGravity: number = g / 2;
    const v: IAutoMovieVector3 = props.velocity ?? projected();
    function projected(): IAutoMovieVector3 {
      const last: IAutoMovieVector3 = beneath(end).root;
      return {
        x: (last.x - origin.x) / span,
        y: (last.y - origin.y) / span + halfGravity * span,
        z: (last.z - origin.z) / span,
      };
    }
    if (props.land !== undefined) {
      const flying: IAutoMovieVector3 = prepareHumanFrame(
        context,
        props.takeoff ?? { type: "root" },
      )(beneath).at(start).position;
      const height: number = AutoMovieMotionHumanFrame.prepareAt(context, {
        target: props.land,
      })(end).position.y;
      const reached: number = flying.y + (v.y - halfGravity * span) * span;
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
          fix: "size the arc's window from AutoMovieMotionHumanFlight.solve's duration",
        });
    }
    const heading: IAutoMovieQuaternion = humanPostureHeading(takeoff);
    const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
      context.beneath ?? [];
    return prepareHumanPart({
      tracks: [
        {
          type: "root",
          start,
          end,
          position: {
            times: [start, end],
            width: 3,
            degree: 3,
            // OpenStax University Physics, section 4.3, equations 4.19 and 4.22.
            // The cubic stores the exact quadratic with a zero cubic term.
            coefficients: [
              origin.x,
              v.x,
              0,
              0,
              origin.y,
              v.y,
              -halfGravity,
              0,
              origin.z,
              v.z,
              0,
              0,
            ],
          },
          rotation:
            parts.length !== 0
              ? prepareArcRotation(start, end, heading, beneath, parts)
              : prepareHumanCurve({
                  type: "rotation",
                  keys: [{ type: "stop", time: start, value: heading }],
                }),
        },
      ],
      events:
        props.land === undefined
          ? []
          : [{ name: "land", ratio: end / props.phases.end }],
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
    // Calls AutoMovieEngineMotionBallistic.prepareDragCoast.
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
    // Calls AutoMovieEngineMotionBallistic.prepareDragCoast.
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


/* The horizontal launch surface, frozen at action origin. */
function waterEntrySupport(
  context: IAutoMovieMotionHumanActionContext,
  support: IAutoMovieMotionHumanFlight.IWaterEntry["support"],
): number {
  if (support.kind === "ground") return support.height ?? 0;
  let surface: IAutoMovieMotionHumanPerformanceAim.IResult;
  try {
    if (support.point === undefined) {
      const frame: IAutoMovieRigidTransform = context
        .prop(support.subject)
        .frame(context.offset);
      surface = {
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
      };
    } else
      surface = context.prepareAim({
        kind: "prop",
        subject: support.subject,
        point: support.point,
      })(context.offset);
  } catch {
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "support",
      value: support.point ?? support.subject,
      reason: "the named launch support has no frame at the action's start",
      fix: "declare a launch prop and its level bearing frame",
    });
  }
  if (
    surface.normal.y <
    Math.cos((AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "support",
      value: surface.normal.y,
      reason: "a supported dive requires a level launch surface",
      fix: "use an upward-facing horizontal bearing frame",
    });
  return surface.point.y;
}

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

/** Refine the inherited attitude against the rotation the root track displays. */
function prepareArcRotation(
  start: number,
  end: number,
  heading: IAutoMovieQuaternion,
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanPreparedCurve {
  const at = (t: number): IAutoMovieQuaternion =>
    humanPostureHeading(beneath(t));
  // At the end the arc stops writing. Use its side of any change there.
  const insideEnd: number =
    end === Infinity
      ? Number.MAX_VALUE
      : AutoMovieEngineMath.adjacentFloat64(end, false);
  const arrival: IAutoMovieQuaternion = at(insideEnd);
  const bound: number =
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180;
  // A short turn can lie between the arc's initial quarter points.
  const instants: number[] = [start, end];
  for (const part of parts)
    for (const track of part.tracks) {
      if (
        track.type !== "root" &&
        !(track.type === "posture" && track.channels.includes("root"))
      )
        continue;
      const first: number = Math.max(start, track.start);
      const last: number = Math.min(end, track.end);
      if (first >= last) continue;
      if (first > start) instants.push(first);
      if (last < end) instants.push(last);
      for (const curve of [
        track.type === "root" ? track.rotation : undefined,
        track.weight,
        track.mask,
      ])
        for (const time of curve?.times ?? [])
          if (first < time && time < last) instants.push(time);
    }
  instants.sort((a: number, b: number): number => a - b);
  let rotation!: IAutoMovieMotionHumanPreparedCurve;
  placeHumanKeys({
    times: instants.filter(
      (time: number, i: number): boolean => time !== instants[i - 1],
    ),
    error: (times: readonly number[]): ((t: number) => number) => {
      rotation = prepareHumanCurve({
        type: "rotation",
        keys: times.map(
          (time: number, i: number): AutoMovieEngineMotionKeyCurve.IRotationKey =>
            i === 0
              ? { type: "stop", time, value: heading }
              : i === times.length - 1
                ? { type: "stop", time, value: arrival }
                : { type: "pass", time, value: at(time) },
        ),
      });
      const read: (t: number) => IAutoMovieQuaternion =
        prepareReadPreparedRotation(rotation);
      return (t: number): number =>
        AutoMovieEngineQuaternion.angle(
          read(t),
          t === end ? arrival : at(t),
        ) / bound;
    },
  });
  return rotation;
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
