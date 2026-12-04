import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CHANNEL_ORDER } from "../compose/internal/HUMAN_CHANNEL_ORDER";
import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import { prepareHumanCurve } from "../compose/prepared/prepareHumanCurve";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../perform/internal/prepareReadPreparedRotation";
import type { IHumanPoseBones } from "../posture/internal/IHumanPoseBones";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../posture/internal/prepareAssembleHumanPosture";
import { prepareHumanPostureRawTranslated } from "../posture/internal/prepareHumanPostureRawTranslated";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFall } from "./internal/prepareHumanFall";
import { prepareHumanFallPart } from "./internal/prepareHumanFallPart";
import { prepareHumanFlightArrest } from "./internal/prepareHumanFlightArrest";
import { prepareHumanFlightBounce } from "./internal/prepareHumanFlightBounce";
import { prepareHumanFlightBouncePart } from "./internal/prepareHumanFlightBouncePart";
import { prepareHumanFlightDiveLineup } from "./internal/prepareHumanFlightDiveLineup";
import { prepareHumanFlightFeetFirstImmersion } from "./internal/prepareHumanFlightFeetFirstImmersion";
import { prepareHumanFlightImpact } from "./internal/prepareHumanFlightImpact";
import { prepareHumanFlightLeap } from "./internal/prepareHumanFlightLeap";
import { prepareHumanFlightMatArrival } from "./internal/prepareHumanFlightMatArrival";
import { prepareHumanFlightOneFootSupport } from "./internal/prepareHumanFlightOneFootSupport";
import { prepareHumanFlightRotation } from "./internal/prepareHumanFlightRotation";
import { prepareHumanFlightSwing } from "./internal/prepareHumanFlightSwing";
import { prepareHumanFlightSwingPart } from "./internal/prepareHumanFlightSwingPart";
import { prepareHumanFlightTakeoffLanding } from "./internal/prepareHumanFlightTakeoffLanding";
import { prepareHumanFlightTether } from "./internal/prepareHumanFlightTether";
import { prepareHumanFlightWaterImmersion } from "./internal/prepareHumanFlightWaterImmersion";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";

/**
 * Moves the body through the air under gravity alone: a jump's rise and
 * fall, a dunk's flight to the rim, a drop from a hang, a dive's entry.
 *
 * Airborne, gravity is the only external force, so the centre of mass rides
 * a parabola fixed by its take-off velocity, `p(t) = p0 + v t - g t² / 2`, and
 * the whole-body angular momentum about it is conserved (Hay 1993, The
 * Biomechanics of Sports Techniques, ch. 2. Yeadon 1990, J Biomech 23:59).
 * `solve` finds the velocity between two points. `arc` places the root on
 * the parabola. `rotate` prepares the body's rotation about its centre of mass
 * through the engine's take-off and airborne rotation solvers.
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
   * `hipsAt` sample evaluates a constant-cost parabola. The optional second
   * preparation stage, `prepareImmersion`, writes the fixed entry shape
   * from line-up through braking and rest. It checks the displayed markers
   * at line-up and stop. Each track sample translates the same direct pose.
   *
   * @param context The occurrence with both feet planted on the launch support.
   * @param props The support, water plane, keys and release conditions.
   * @returns The placed entry, its event and contacts, the airborne hips
   *   reader and the preparation stage for the terminal display.
   * @throws {AutoMovieMotionHumanRefusal} When the support, keys or crossing
   *   fall outside the hands-first flight model. The immersion stage refuses
   *   an off-clock or wet line-up, unsupported entry shape or shallow stop.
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
    const measured: Omit<
      IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
      "prepareImmersion"
    > = {
      time,
      bracket: { start: time, end: time },
      posture: prepareHumanPostureRawTranslated(shape)(
        AutoMovieEngineVector3.add(shape.root, delta),
      ),
      hand,
      point: AutoMovieEngineVector3.add(wrist, delta),
      hips,
      velocity: { x: velocity.x, y: -speed, z: velocity.z },
      event: { name: "waterEntry", time },
      contacts,
      hipsAt,
    };
    return {
      ...measured,
      prepareImmersion: prepareHumanFlightWaterImmersion.prepare(
        release,
        measured,
        markers,
        wrist.y,
      ),
    };
  }

  /**
   * Prepare a feet-first crossing and its dry-to-immersed display.
   *
   * The measured heel, sole, ball or toe shares its exact crossing second and
   * incoming hip velocity with the held shape's braking track. The dry proof
   * covers the eight foot sockets and the hips, head, wrists and ankles. Those
   * markers must stay within the patch from entry through the stop.
   *
   * Preparation reads the displayed release and entry shape, then places the
   * dry and wet tracks together on one action clock. Display reads the prepared
   * ballistic path and shape curves or translates the held shape during braking.
   *
   * @param context The occurrence with both feet planted on the launch support.
   * @param props The support, patch, direct entry shape and launch conditions.
   * @returns The leading foot contact and its display preparation stage.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable release, infeasible
   *   marker crossing, wet line-up, shallow stop or drift outside the patch.
   */
  export function prepareFeetFirstWaterEntry(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IFeetFirstWaterEntry,
  ): IAutoMovieMotionHumanFlight.IPreparedFeetFirstWaterEntry {
    return prepareHumanFlightFeetFirstImmersion(context, props, () =>
      waterEntrySupport(context, props.support),
    );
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
    const apex: number | undefined = typeof props.apex === "object"
      ? props.apex.share * (context.body.measure.thigh + context.body.measure.shank)
      : props.apex;
    if ((apex === undefined) === (props.duration === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "apex",
        value: apex ?? null,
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
    if (apex !== undefined) {
      positive("apex", apex, "m");
      if (apex < rise)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "apex",
          value: apex,
          feasible: {
            kind: "range",
            minimum: rise,
            maximum: null,
            unit: "m",
          },
          reason: `the arrival lies ${rise.toFixed(3)} m above the take-off, higher than the ${apex.toFixed(3)} m apex`,
          fix: "jump higher, or aim lower",
        });
      vy = Math.sqrt(2 * g * apex);
      duration = (vy + Math.sqrt(2 * g * (apex - rise))) / g;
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
   * holds them. Use `rotate` to author a turn during flight.
   *
   * The part is one root track over `[start, end)`. Its position is the
   * constant-gravity polynomial, with the flight's rates at both ends.
   * Attitude keys include the underlying root track boundaries and the known
   * rotation and weight keys within their active windows. The terminal key
   * reads the incoming side at `end`. The fit checks angular error at the
   * quarter, half and three-quarter points of each span. An opaque posture
   * reader can vary between those checks. With `land`, the part emits `land`
   * at `end`. An explicit-velocity arc under positive gravity that spans the
   * whole action without a named landing hands the next action an airborne
   * entry. Use {@link land} in the next action to absorb the incoming velocity
   * and open its foot plants.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the take-off velocity, the flying
   *   point, gravity and the landing.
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
    const airborne: boolean =
      start === 0 &&
      end === props.phases.end &&
      g > 0 &&
      props.velocity !== undefined &&
      props.land === undefined;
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
          : [{ name: "land", time: end }],
      ...(airborne ? { ends: { kind: "airborne" as const } } : {}),
    });
  }

  /**
   * Time a trampoline bout before authoring its phases: each flight's
   * take-off, apex and touchdown second and its apex height.
   *
   * Use it to size `bounce`'s window (`end` at least `duration` after `start`)
   * and to name instants on the flights. It is pure and places nothing.
   *
   * The first flight rises `min(apex, push)`. Each later apex is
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
   */
  export function bounced(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBed,
  ): IAutoMovieMotionHumanFlight.IBounced {
    return prepareHumanFlightBounce.prepare(context.body.massModel.mass, props);
  }

  /**
   * Bounce on a trampoline: repeated flights from the bed, building to the
   * apex, then a last landing absorbed into a stand on the bed.
   *
   * Use it as the base of a bounce bout. Size its window with `bounced`.
   * Bed names the root or level site of a separately movable rigid bed prop.
   * Both feet begin at its rest height.
   *
   * The flights and contacts follow `bounced`. On each contact both feet stay
   * on the bed, which sinks and rises under them on a quarter sine each way,
   * meeting the landing and take-off speeds. Each flight carries the root on
   * the parabola `arc` writes. The joints keep the posture before the bout;
   * compose arm and leg shapes as other parts.
   *
   * The root and bed tracks use the same displacement at each contact.
   * Each foot plants in the moving bed frame. Events are `takeoff{k}`,
   * `apex{k}` and `touchdown{k}` for each flight k from 0.
   *
   * Source: Jaques 2008 for the bed; ballistic flight in closed form (Hay
   * 1993).
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the bed and the bouncing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} The parameter refusals from
   *   `bounced`, `affordance` on an unsupported bed frame, `base` when
   *   a foot starts above or below the bed, and `parameter` on a short `end`.
   */
  export function bounce<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IBounce<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightBouncePart(context, props);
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
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `landing` when the
   *   prepared release search finds no touchdown within site tolerance, or
   *   on `anchor` when the hips start at or above it or on its vertical.
   */
  export function swung(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IPendulum,
  ): IAutoMovieMotionHumanFlight.ISwung {
    return prepareHumanFlightSwing.prepare(context, props, 0).timing;
  }

  /**
   * Swing on a rope and let go onto a landing: take off holding the rope,
   * swing under its anchor, release, fly and land into a stand.
   *
   * Name `release` and size `end` with `swung`. At take-off both displayed
   * palms meet the movable rigid prop's bar site. The prop's root coincides
   * with the pivot. Land on a level world frame or a fixed prop root or site.
   *
   * The prepared angle carries the body and prop together until `release`.
   * The hips then follow a drag-free projectile and the planted legs absorb
   * the arrival into a stand. The part publishes hand grips until release,
   * foot plants from contact and the events `takeoff`, `release`, `touchdown`.
   *
   * Source: as `swung`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the instants, the anchor, the rope and the
   *   landing.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on an unsupported rope,
   *   missed grip, pivot or landing. `parameter` when `release` or `end`
   *   disagrees with the measured clock.
   */
  export function swing<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ISwing<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightSwingPart(context, props);
  }

  /**
   * Fall and be caught by a wire or line: a free fall, a braking to rest, a
   * hold, then a lowering to the floor.
   *
   * Animate a virtual performer descending from a raised pose to the world
   * floor. The root keeps the attitude and horizontal position beneath
   * `start` and leaves the joints to the surrounding motion.
   *
   * The root falls free for `drop` and reaches `v = sqrt(2 g drop)`. It then
   * brakes uniformly to rest at `stop` above the floor, hangs for `hold`
   * seconds and is lowered to the floor on a minimum-jerk profile, the feet
   * landing at `end`.
   *
   * The part emits `caught` at the start of braking, `stopped` at rest and
   * `land` at the end. Both foot plants are declared at `land`.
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
   *   than the bound; `parameter` on a negative `hold` or on `end` when
   *   the window leaves no time for the lowering.
   */
  export function arrest<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IArrest<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightArrest(context, props);
  }

  /**
   * Crouch and push off the displayed, still ground support.
   *
   * The first half lowers the root to the requested knee depth. The second
   * half raises it as the bearing foot or feet pivot on their balls and
   * reaches the requested root rate at `time`. A two-foot push is vertical.
   * A one-foot push holds the other leg in its displayed shape, clear of the
   * ground through the crouch. Arms optionally swing forward. Emits
   * `takeoff` at `time` and ends `airborne`. Skill and seed leave this unchanged.
   *
   * Source: AutoMovie `eb9a001c`, `compose/airborne/jumpPath.ts`,
   * `jumpPushRocker.ts` and `jumpPushArms.ts`.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, feet, velocity, depth and arms.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} For a moving or unplanted stance,
   *   a loaded opposite foot in a one-foot push, a horizontal two-foot push,
   *   an unordered cue, or depth, speed or clearance outside the push's range.
   */
  export function takeoff<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightTakeoffLanding.prepareHumanFlightTakeoff(
      context,
      props,
    );
  }

  /**
   * Absorb a flat touchdown and settle on its bearing feet.
   *
   * Read an airborne entry or a keyed incoming root tangent. The displayed
   * soles must already meet the floor or their fixed world targets at `time`.
   * On two feet the root keeps its incoming vertical speed at contact and
   * stops horizontal travel. On one foot it arrests the displayed incoming
   * tangent over the compression interval before recovering, with the other
   * leg held clear in its displayed shape. Only the selected feet plant.
   * Emits `touchdown` and `stood` and ends `standing`.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, feet, targets and depth.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable incoming tangent,
   *   a staggered landing, an off-plane or unreachable sole, or an end cue
   *   before the stance can rise.
   */
  export function land<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILand<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightTakeoffLanding.prepareHumanFlightLanding(
      context,
      props,
    );
  }

  /**
   * Carry a moving touchdown through a fixed sole and ball pivot to toe-off.
   *
   * The displayed incoming pose and world root rate open the contact. The
   * other leg keeps its displayed angles. Compose a following arc using the
   * same release velocity. The phase structure follows the one-foot running
   * stance in Maus et al.'s spring-mass model (2015, PMC4305406).
   *
   * @param context The occurrence over its displayed incoming flight.
   * @param props The contact instants, foot, compression and outgoing velocity.
   * @returns The support and release part.
   * @throws {AutoMovieMotionHumanRefusal} If the strike, support reach, free
   *   leg clearance or requested root rates fall outside the prepared contact.
   */
  export function supportOneFoot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IOneFootSupport<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, side, depth, heel, velocity, height = 0 } = props;
    return prepareHumanFlightOneFootSupport(context, {
      type: "rebound",
      start: phases.time(props.start),
      pivot: phases.time(props.pivot),
      end: phases.time(props.end),
      clockEnd: phases.end,
      side,
      depth,
      heel,
      velocity,
      height,
    });
  }

  /**
   * Carry the first material arrival onto a finite mat's loaded response.
   *
   * The face and displayed exterior define touchdown. A critical spring-damper
   * mode takes the contact point's normal rate. The received shape and movable
   * mat layer share the same prepared compression trajectory.
   *
   * @param context The occurrence over the prepared incoming flight.
   * @param props The finite mat site, material response and search window.
   * @returns The bearing motion and the receiving layer's drive.
   * @throws {AutoMovieMotionHumanRefusal} For a missed face, wrong bearing part,
   *   unsuitable mat layer or a response exceeding its available compression.
   */
  export function landOnMat<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMatArrival<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, mat, land, frequency, travel } = props;
    return prepareHumanFlightMatArrival(context, {
      start: phases.time(props.start),
      through: phases.time(props.through),
      end: phases.time(props.end),
      clockEnd: phases.end,
      mat,
      land,
      frequency,
      travel,
    });
  }

  /**
   * Bind dry shape changes from the displayed release to a hands-first entry.
   *
   * The dry part and terminal flight share the measured hip path and the
   * same held shape at line-up. Compose immersion beginning at that instant.
   * The release, airborne shape and entry phases follow Walker et al. (2017,
   * PMID 27762669).
   *
   * @param context The supported occurrence over its launch motion.
   * @param props The release second, water, entry shape and launch conditions.
   * @returns The water measurement and its dry line-up preparation stage.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable release pose,
   *   an infeasible entry or a marker that cannot stay dry before line-up.
   */
  export function prepareDive(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IDive,
  ): IAutoMovieMotionHumanFlight.IPreparedDive {
    const prepared: ReturnType<typeof prepareHumanFlightDiveLineup.prepare> =
      prepareHumanFlightDiveLineup.prepare(context, props, (entry) =>
        prepareWaterEntry(context, entry),
      );
    return {
      entry: prepared.entry,
      prepareLineup<Instant extends string>(
        lineup: IAutoMovieMotionHumanFlight.IDiveLineup<Instant>,
      ): IAutoMovieMotionHumanPreparedPart {
        const { phases, end, keys }: IAutoMovieMotionHumanFlight.IDiveLineup<Instant> = lineup;
        return prepared.prepareLineup(phases.time(end), keys?.map(({ time, posture }) => ({ time: phases.time(time), posture })));
      },
    };
  }

  /**
   * Fly with somersaults and twists: leave, close into a shape, open and touch.
   *
   * Read the seconds and momentum from `measureRotate`. Use it for saltos,
   * handsprings, dives and skating jumps. For a flight that does not turn use
   * `arc`.
   *
   * The take-off solver finds the constant world momentum that reaches the
   * requested somersault and twist with the chosen joint profile. The
   * ballistic centre of mass and the rotating shape's offset place the root.
   *
   * Cases: a salto (1 somersault); a back handspring (-1, then hands on
   * `AutoMovieMotionHumanBase.support`); a cartwheel flight (`sagittal`); a
   * figure-skating jump (twists alone); a high jump (`arch`); a platform dive
   * (`pike`).
   *
   * Writes every posture channel over `[start, end)`, emits `closed`, `apex`
   * and `opened`, and ends `airborne` with no contact claim. Playback reads
   * the judged orientation, prepared centre offset and timed joint profile.
   *
   * Source: Yeadon, Atha and Hales (1990), doi:10.1016/0021-9290(90)90372-A,
   * through `AutoMovieEngineMotionAirborneTakeoff.prepareSolve`.
   *
   * @param context The occurrence's context.
   * @param props The phases, turns, shape, velocity, instants and landing.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on an off-clock `end`,
   *   unordered shape instants or an unmet turn request, and `reach` on a
   *   missed landing.
   */
  export function rotate<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IRotate<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const turn: ReturnType<typeof prepareHumanFlightRotation> =
      prepareHumanFlightRotation(context, props, {
        start,
        end,
        ...(props.closed === undefined
          ? {}
          : { closed: props.phases.time(props.closed) }),
        ...(props.open === undefined
          ? {}
          : { open: props.phases.time(props.open) }),
      });
    return prepareHumanPart({
      tracks: [{
        type: "posture",
        name: `flightRotate:${start}:${end}`,
        slot: 0,
        start,
        end,
        over: true,
        channels: HUMAN_CHANNEL_ORDER,
        driven: HUMAN_CHANNEL_ORDER,
        read: turn.read,
      }],
      events: [
        { name: "closed", time: turn.closed },
        { name: "apex", time: turn.apex },
        { name: "opened", time: turn.open },
      ].sort((a, b): number => a.time - b.time),
      ends: { kind: "airborne" },
      flights: 1,
    });
  }

  /**
   * Read a turning flight's seconds, angular momentum and apex for this body.
   *
   * Reads the take-off at action second zero and uses the default shape
   * instants, one fifth into the flight and one fifth before touchdown. Use
   * its duration to time `rotate` from equivalent take-off geometry.
   *
   * @param context The occurrence's context.
   * @param props The turns, shape, velocity and landing.
   * @returns The measure, or why it cannot be taken: `parameter` on `somersaults`
   *   or `twists` beyond the flight's time, or `reach` on `land` off its path.
   */
  export function measureRotate(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureRotate,
  ): IAutoMovieMotionHumanFlight.IRotateMeasure {
    try {
      return prepareHumanFlightRotation(context, props).measure;
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Prepare a fall through air, with optional canopy inflation.
   *
   * Start at the root beneath `start`. Add the elapsed seconds from
   * `measureFall` to `start` for `open` and `end`, using the same exit geometry.
   * `open` is required with a canopy and omitted otherwise. Read `land` at
   * `start` as a fixed frame. The root follows gravity and quadratic drag
   * until it reaches the landing height. Drag area interpolates linearly from
   * the body's to the canopy's over `canopy.inflation` seconds.
   *
   * Whole-body keys shape the rotation and joints from the exit posture.
   * Key yaw is relative to the exit heading. Lift offsets the displayed root
   * by the given share of stature without changing the measured path. The
   * last shape holds through touchdown.
   *
   * Emits `opened` at the start of inflation and `inflated` at full inflation
   * with a canopy, and `touchdown` at `end`. The part ends `airborne` with no
   * contact window. Compose `land` for ground support. Skill and seed leave
   * the trajectory unchanged.
   *
   * @param context The occurrence's context.
   * @param props The named instants, exit velocity, drag areas in m², landing
   *   frame and optional shape keys in strictly increasing order.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} The same physical refusals as
   *   `measureFall`; `parameter` on a missing or mismatched `open` or `end`, a
   *   key outside the ordered fall window, or a path too sharp for the film's
   *   finest key spacing.
   */
  export function fall<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IFall<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const clock: IAutoMovieMotionInterval = readFallClock(
      props,
      props.phases.time(props.start),
    );
    const { entry, path }: IPreparedFallAt = prepareFallAt(
      context,
      props,
      clock.start,
    );
    return prepareHumanFallPart(
      context.body.measure.stature,
      props,
      clock,
      entry,
      path,
    );
  }

  /**
   * Prepare a fall before timing its opening and touchdown cues.
   *
   * Read the displayed root and landing frame once at `start`. Use the
   * measured seconds for the phase clock, then place the same trajectory
   * with its posture keys. Placement keeps the prepared exit second and
   * fits the displayed curve without preparing the drag response again.
   *
   * @param context The occurrence's context.
   * @param props The exit velocity, drag, canopy and landing frame.
   * @param start The exit second on the action clock. Defaults to zero.
   * @returns The elapsed measures and the placement command.
   * @throws {AutoMovieMotionHumanRefusal} For a negative exit second or the
   *   physical refusals of {@link fall}. Placement applies its cue and key refusals.
   */
  export function prepareFall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
    start: number = 0,
  ): IAutoMovieMotionHumanFlight.IPreparedFall {
    AutoMovieMotionHumanRefusal.Bound.least("start", start, 0, "s");
    const stature: number = context.body.measure.stature;
    const { entry, path }: IPreparedFallAt = prepareFallAt(
      context,
      props,
      start,
    );
    return {
      measure: { ...path.measure },
      inflatedDuration: props.canopy === undefined
        ? 0
        : path.measure.land - path.measure.open - props.canopy.inflation,
      place<Instant extends string>(
        window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
      ): IAutoMovieMotionHumanPreparedPart {
        const clock: IAutoMovieMotionInterval = readFallClock(window, start);
        return prepareHumanFallPart(stature, window, clock, entry, path);
      },
    };
  }

  /**
   * Measure opening and touchdown from the exit, in seconds.
   *
   * The displayed entry root is the exit. A `land` frame is fixed at action
   * second zero and must lie on the root path within the site tolerance. With
   * no frame the landing is the horizontal world plane at `y = 0`. Exit
   * velocity defaults to zero. Use the measured seconds to time `fall`.
   *
   * For body mass `m`, standard gravity `g` and standard air density `ρ`,
   * the free-fall terminal speed is `sqrt(2 m g / (ρ drag))`. The landing
   * speed is the magnitude of the velocity at touchdown. `open` equals
   * touchdown without a canopy. Skill and seed leave the measure unchanged.
   * The drag area and height trigger follow RocketPy `9bd6ad3`, with the
   * finite inflation ramp from NASA CPAS (2011), equation 2.
   *
   * @param context The occurrence's context.
   * @param props The drag, canopy and landing.
   * @returns The measure, or `parameter` for nonpositive drag, height or
   *   inflation, opening at or above the exit, or insufficient height to
   *   inflate. A landing at or above the exit or off the path returns `reach`
   *   on `land`.
   */
  export function measureFall(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
  ): IAutoMovieMotionHumanFlight.IFallMeasure {
    try {
      const origin: IAutoMovieVector3 = (context.beneath?.length ?? 0) === 0
        ? (context.entry.pose.root?.translation ?? context.entry.posture.root)
        : prepareHumanBeneath(context)(0).root;
      return prepareHumanFall.prepare(context, props, origin, 0).measure;
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Measure the first taut and lowest instants of the virtual cord from rest.
   *
   * Measure seconds from the displayed root at action second zero. If the
   * root only approaches equilibrium, `lowest` is infinite and `drop` is the
   * limiting distance from the anchor. Skill and seed leave this unchanged.
   *
   * @param context The occurrence's context.
   * @param props The anchor and the cord.
   * @returns The measure or a typed refusal for the cord parameters, an
   *   off-axis start, or a path below the scene floor.
   */
  export function measureTether(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureTether,
  ): IAutoMovieMotionHumanFlight.ITetherMeasure {
    try {
      return prepareHumanFlightTether.measureHumanFlightTether(context, props);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Animate a velocity-only launch and absorb a simultaneous two-foot landing.
   *
   * Carries the entry shape along a non-spinning ballistic arc. The displayed
   * soles meet the horizontal world plane at `time`. At contact it transfers
   * to the same compression and rise as `land`. Emits `launched` and `landed`
   * and ends `standing` with both feet planted.
   *
   * @param context The occurrence's context.
   * @param props The phases, launch, instants, landing part, surface and postures.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} For a launch with spin, an impulse,
   *   a non-foot contact, airborne shape keys, or an infeasible landing.
   */
  export function impact<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IImpact<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightImpact(context, props, arc);
  }

  /**
   * Leave a moving support at its own velocity, fly and land standing.
   *
   * Add `measureLeap`'s duration to `start` for the touchdown cue. The root
   * inherits the carrying site's point velocity and adds the push in the
   * seat frame. The legs unfold into simultaneous footprints on the world
   * floor, then absorb the landing and rise. Emits `left`, `touchdown` and
   * `stood`. It ends `standing`.
   *
   * @param context The occurrence's context.
   * @param props The phases, seat, push and instants.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} For an unmatched seated support,
   *   infeasible floor crossing, mismatched touchdown cue or short rise.
   */
  export function leap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ILeap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightLeap.prepare(context, props);
  }

  /**
   * Read a leap's flight seconds, its release velocity and its landing point.
   *
   * Reads the seated support at the named action second and includes the
   * site's linear velocity and the root's orbital velocity about the site.
   * The landing point is between the footprints on the world floor.
   *
   * @param context The occurrence's context.
   * @param props The seat, the second it is left and the push.
   * @returns The measure or a typed refusal for an unmatched seat, a time before
   *   entry, or a release without a descending floor crossing.
   */
  export function measureLeap(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureLeap,
  ): IAutoMovieMotionHumanFlight.ILeapMeasure {
    try {
      return prepareHumanFlightLeap.measureHumanFlightLeap(context, props);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      const { kind, axis, value, feasible, reason, fix } = error;
      return { success: false, kind, axis, value, feasible, reason, fix };
    }
  }

  /**
   * Animate a vertical fall and rebound on a virtual elastic cord.
   *
   * Freeze the anchor at `start`, directly over the displayed root. The root
   * free-falls while the cord is slack and follows a damped spring while the
   * cord pulls. The motion publishes the first `taut`, `lowest` and `rebound`
   * cues that occur in its window. It holds the entry attitude and ends
   * `airborne` without a contact window.
   *
   * @param context The occurrence's context.
   * @param props The phases, anchor, cord, window and velocity.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} For an off-axis start or velocity,
   *   a nonpositive length or stiffness, an invalid damping ratio or a path
   *   below the scene floor.
   */
  export function tether<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.ITether<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanFlightTether.prepare(context, props);
  }
}

interface IPreparedFallAt {
  entry: IAutoMovieMotionHumanPosture;
  path: prepareHumanFall.IHumanFallPath;
}

/** Bind the exit posture and the drag response at the same second. */
function prepareFallAt(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IPreparedFallAt {
  const entry: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    start,
  );
  return {
    entry,
    path: prepareHumanFall.prepare(context, props, entry.root, start),
  };
}

/** Read the placement window before laying out its trajectory and keys. */
function readFallClock<Instant extends string>(
  window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
  start: number,
): IAutoMovieMotionInterval {
  const end: number = window.phases.time(window.end);
  AutoMovieMotionHumanRefusal.Bound.above("end", end, start, "s");
  return { start, end };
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
