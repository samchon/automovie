import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceDirected,
  IAutoMovieMotionHumanForceImpulsed,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanForceExchangeAnswer } from "../compose/internal/humanForceExchangeAnswer";
import { prepareHumanForceExchangeDrawn } from "../compose/internal/humanForceExchangeDrawn";
import { prepareHumanForceExchangeEdge } from "../compose/internal/humanForceExchangeEdge";
import { prepareHumanForceExchangeEntry } from "../compose/internal/humanForceExchangeEntry";
import { prepareHumanForceExchangePartner } from "../compose/internal/humanForceExchangePartner";
import { humanForceExchangeSustained } from "../compose/internal/humanForceExchangeSustained";
import { prepareHumanForceExchangeThrown } from "../compose/internal/humanForceExchangeThrown";
import type { IHumanForceExchangeAnswer } from "../compose/internal/IHumanForceExchangeAnswer";
import type { IHumanForceExchangeStance } from "../compose/internal/IHumanForceExchangeStance";
import type { IHumanForceExchangeThrow } from "../compose/internal/IHumanForceExchangeThrow";
import type { IHumanPathKey } from "../compose/prepared/IHumanPathKey";
import { joinHumanParts } from "../compose/prepared/joinHumanParts";
import { prepareKeyHumanPath } from "../compose/prepared/keyHumanPath";
import { placeHumanKeys } from "../compose/prepared/placeHumanKeys";
import type { IHumanChangeKey } from "../compose/prepared/IHumanChangeKey";
import { prepareHumanChange } from "../compose/prepared/prepareHumanChange";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPathError } from "../compose/prepared/prepareHumanPathError";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { turnHumanPosture } from "../posture/internal/turnHumanPosture";
import { AutoMovieMotionHumanBalance } from "./AutoMovieMotionHumanBalance";
import type { IInfluenceKeyTime } from "./internal/IInfluenceKeyTime";
import { influenceKeyTimes } from "./internal/influenceKeyTimes";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { readHumanPushImpulse } from "./internal/readHumanPushImpulse";
import { prepareReadHumanStance } from "./internal/readHumanStance";

/**
 * A force exchanged through grips: the pull one performer exerts on another,
 * the pull that breaks the partner's base at a declared instant (kuzushi), the
 * pulled body's answer (a counter-lean that resists, or a draw along the pull
 * until its base breaks), and the drawn body's turn over the thrower's fulcrum
 * and its flight (the throw).
 *
 * - **Off-balancing.** The partner is a linear inverted pendulum of its own mass
 *   `M` and length `l`
 *   (`AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum`), with
 *   eigenfrequency `ω = sqrt(g / l)` (Hof, Gazendam and Sinke 2005). A constant
 *   horizontal pull `F` at rest gives `x'' = ω² x + F / M`, so the centre moves
 *   `x(t) = (F / M ω²)(cosh ωt - 1)` along the pull and its extrapolated centre
 *   `x + x' / ω` is `(F / M ω²)(e^{ωt} - 1)`. It leaves the base where the base
 *   ends along the pull, `e` from the centre, at `T = ln(1 + e M ω² / F) / ω`;
 *   the pull that breaks the base at a declared `T` is `F = e M ω² / (e^{ωT} -
 *   1)`.
 * - **Resistance.** A resisting partner leans against the pull until the moments
 *   about the base balance: the pull at grip height `h` shifts the centre of
 *   pressure `F h / (M g)` toward the pull (static moment balance), and the
 *   resistance holds while that shift stays within the base's extent along the
 *   pull.
 * - **Throw.** Once the base is broken, the thrower's fulcrum carries the
 *   partner, who turns about it as a rigid body: `I φ'' = M g r sin φ + τ`,
 *   with `φ` the angle of the centre from the vertical through the fulcrum, `r`
 *   its distance, `I = I_c + M r²` (parallel axes) and `τ` the pull's moment
 *   about the fulcrum while the pull lasts. It starts from the momentum the
 *   pull left and is released where the centre comes level with the fulcrum on
 *   its far side, `φ = π / 2`, then flies with its angular momentum kept
 *   (`AutoMovieEngineMotionAirborneRotation`) until its lowest joint reaches
 *   the floor.
 *
 * The pull, the break and the resistance are closed forms. The swing and the
 * flight are the physical phases, integrated once per answer and read by time.
 * The phases' timing (kuzushi, tsukuri, kake) is not taken from a study of
 * seoi-nage: the instants are the mechanics' own, from the forces and the
 * bodies. The puller plans before the pulled body, which reads the pull in its
 * own `context.forces` (`IAutoMovieMotionHumanPreparedPart.forces`).
 */
export namespace AutoMovieMotionHumanForce {
  /**
   * A pull through grips on a partner, with the puller's lean that meets it.
   *
   * The part records the pull on the partner as one constant sustained force
   * per grip site, the pull spread equally over them, from `from` to `to`
   * (`IAutoMovieMotionHumanPreparedPart.forces`), which the performance
   * adds to the partner's `context.forces`. The pull's reaction acts on the
   * puller at `at`, and the puller leans into it so its moment about the
   * ankles is met by the weight (`AutoMovieMotionHumanBalance.leanInto`).
   *
   * Refuses with `parameter` (axis `to`) for a window that closes at or before
   * its opening, (axis `force`) for a pull that is not positive and (axis
   * `direction`) for a direction with no horizontal part; and as `leanInto`
   * refuses a lean past its range. Skill and seed change nothing.
   *
   * @param context The puller's context.
   * @param props The phases, the partner, the grips, the puller's frame, the
   *   direction, the force and the window.
   * @returns The part: the puller's lean, then the pull's forces.
   */
  export function pull<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IPull<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    if (end <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the pull ends at ${end.toFixed(3)} s, not after it starts at ${start.toFixed(3)} s`,
        fix: "name an end instant after the start",
      });
    if (props.force <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "force",
        value: props.force,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "N",
          open: "minimum",
        },
        reason: "a pull draws its partner with a positive force",
        fix: "give the pull in newtons, above 0",
      });
    const direction: IAutoMovieVector3 = horizontal(props.direction);
    return joinHumanParts([
      AutoMovieMotionHumanBalance.leanInto(context, {
        phases: props.phases,
        force: {
          type: "force",
          newtons: AutoMovieEngineVector3.scale(direction, -props.force),
          at: props.at,
        },
        start: props.start,
        end: props.end,
      }),
      prepareHumanPart({
        forces: humanForceExchangeSustained({
          subject: props.subject,
          sites: props.sites,
          direction,
          force: props.force,
          start,
          end,
        }),
      }),
    ]);
  }

  /**
   * The pull that breaks a partner's base at a declared instant (kuzushi):
   * `pull` with the force `F = e M ω² / (e^{ωT} - 1)`, read from the
   * partner's mass, pendulum and base where the performance places the
   * partner at `from`, and `T` the time from `from` to `until`.
   *
   * Refuses with `parameter` (axis `until`) for a break at or before the
   * start, (axis `edge`) when the partner's centre already lies outside its
   * base along the pull, and as `pull` refuses. Skill and seed change
   * nothing.
   *
   * @param context The puller's context.
   * @param props The phases, the partner, the grips, the puller's frame, the
   *   direction and the window.
   * @returns The part: the puller's lean, then the pull's forces.
   */
  export function unbalance<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IUnbalance<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    if (end <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the base breaks at ${end.toFixed(3)} s, not after the pull starts at ${start.toFixed(3)} s`,
        fix: "name a break instant after the start",
      });
    const direction: IAutoMovieVector3 = horizontal(props.direction);
    const partner: IHumanForceExchangeStance = prepareHumanForceExchangePartner(
      context.performer(props.subject),
    )(context.offset + start);
    return pull(context, {
      phases: props.phases,
      subject: props.subject,
      sites: props.sites,
      at: props.at,
      direction,
      force: breaking({
        mass: partner.model.mass,
        frequency: partner.frequency,
        edge: prepareHumanForceExchangeEdge(
          partner.centre,
          partner.base,
        )(direction),
        duration: end - start,
      }),
      start: props.start,
      end: props.end,
    });
  }

  /**
   * A throw's entry (tsukuri): the thrower's body moves so its fulcrum region
   * stands under the partner's region the throw turns over.
   *
   * Use it in the thrower's law before the partner is thrown (a hip throw's
   * turn-in under the gripped partner); the throw itself is the partner's
   * `pivot`, from the partner's own act.
   *
   * Over the window, the root moves across the floor until the fulcrum region
   * stands at the partner's region, and down until it is at the height of the
   * partner's centre of mass (Kano, Kodokan Judo, 1986: the thrower's hips
   * below the thrown body's), never up; the feet keep their plants, so the
   * knees bend. The partner is read where the performance places it at
   * `from`, the fulcrum once on the body the action is entered with. The
   * root moves from the entry's place on the minimum-jerk curve between stops
   * (Flash and Hogan 1985) from `from` to `to` and holds to the end; so enter
   * from where the action is entered, and step to the partner before it.
   *
   * The part is one root track from `from` to the end. No event, no
   * defaults. Skill and seed change nothing here.
   *
   * Example: `Force.enter(context, { phases, partner: "uke", fulcrum:
   * "rightHip", on: "abdomen", from: "start", to: "ready" })`.
   *
   * Refuses with `parameter` (axis `to`) for a window that closes at or before
   * its opening, and with `participant` when the partner is not placed.
   *
   * @param context The thrower's context.
   * @param props The phases, the partner, the two regions and the window.
   * @returns The part.
   */
  export function enter<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IEnter<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    if (end <= start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the entry ends at ${end.toFixed(3)} s, not after it starts at ${start.toFixed(3)} s`,
        fix: "name an end instant after the start",
      });
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const entered: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.root,
      prepareHumanForceExchangeEntry(context, {
        partner: props.partner,
        fulcrum: props.fulcrum,
        on: props.on,
      })(entry, context.offset + start),
    );
    const keys: readonly { time: number; value: IAutoMovieVector3 }[] = [
      { time: start, value: entry.root },
      { time: end, value: entered },
      ...(props.phases.end > end
        ? [{ time: props.phases.end, value: entered }]
        : []),
    ];
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start,
          end: props.phases.end,
          position: keys.map(
            ({ time, value }): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type: "stop",
              time,
              value,
            }),
          ),
          rotation: keys.map(
            ({ time }): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type: "stop",
              time,
              value: humanPostureHeading(entry),
            }),
          ),
        }),
      ],
    });
  }

  /**
   * A pulled body's answer to the sustained forces on it.
   *
   * Use it in the pulled body's own law, after the puller's `pull` or
   * `unbalance`: read its instants first with `response`, and turn a drawn
   * body over a fulcrum with `pivot`.
   *
   * The pull is the horizontal sum of the sustained forces open at `from`, or
   * of the first to open after it, answered from its onset, lasting until the
   * first of them ends. The body resists while the counter-lean's shift `F h /
   * (M g)` stays inside its base behind: it leans away about its ankles until
   * its centre has moved back by that shift, over its own time `1 / ω` on a
   * minimum-jerk profile, and holds. Otherwise it is drawn: it tips along the
   * pull about its ankles as its centre travels by the pendulum under the
   * pull, until its extrapolated centre leaves the base (kuzushi), and holds
   * there. The centre moves along the facing by the whole body's tip and
   * across it by the pelvis carried sideways over the planted legs (Winter
   * 1995).
   *
   * The part changes the root and the trunk over the body beneath from `from`
   * to `to`, keyed at the start, at the brace or break, at `to` and every
   * tenth of a second between, and carries the event `braced` when the
   * counter-lean is full or `kuzushi` at the break.
   *
   * Refuses with `parameter` (axis `outcome`) when no sustained pull acts on
   * the body from `from` on, when a stated resist passes the base behind (with
   * the force range that can be resisted), or when a stated draw's pull ends
   * before the base breaks (with the force that breaks it in time); and (axis
   * `to`) when the base breaks after `to`.
   *
   * Skill and seed change nothing.
   *
   * @param context The pulled body's context.
   * @param props The phases, the window and the stated outcome.
   * @returns The part.
   */
  export function respond<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IRespond<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.time(props.end);
    const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
      context,
      start,
      props.outcome,
    );
    const decisive: number =
      answered.outcome === "resist"
        ? Math.min(answered.braced, end - start)
        : answered.broken;
    if (start + decisive > end)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start + decisive,
          maximum: null,
          unit: "s",
        },
        reason: `the base breaks at ${(start + decisive).toFixed(3)} s, after the answer ends at ${end.toFixed(3)} s`,
        fix: "end the answer at or after the break",
      });
    // The answer is read on the body beneath at each key, the feet it
    // stands on kept, and rides that body as a change between keys.
    const decided: number = start + decisive;
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        [
          ...influenceKeyTimes(
            { start: start, end: decided, rise: 0, fall: 0, peak: 1 },
            true,
          ),
          ...influenceKeyTimes(
            { start: decided, end: end, rise: 0, fall: 0, peak: 1 },
            true,
          ).slice(1),
        ].map((key: IInfluenceKeyTime): IHumanChangeKey => {
          const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
          return {
            ...key,
            beneath,
            changed: answered.move(beneath, key.time - start),
          };
        }),
        start,
        end,
      ),
      events: [
        {
          name: answered.outcome === "resist" ? "braced" : "kuzushi",
          time: decided,
        },
      ],
    });
  }

  /**
   * A pulled body's answer read before it is planned, so a law sizes its
   * phases on the mechanics: the outcome, the pull's onset, when the
   * counter-lean is full, when the base breaks and, with a fulcrum, when the
   * thrown body leaves it and lands; seconds since `from`.
   *
   * Use it to author the phases that `respond` and `pivot` then fill; it
   * plans nothing.
   *
   * Refuses as `respond` refuses the answer, and as `pivot` refuses the throw.
   * Skill and seed change nothing.
   *
   * @param context The pulled body's context.
   * @param props The answer's start, the stated outcome and the throw.
   * @returns The answer's instants.
   */
  export function response(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IResponseProps,
  ): IAutoMovieMotionHumanForce.IResponse {
    const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
      context,
      props.start,
      props.pivot === undefined ? props.outcome : "drawn",
    );
    const read: IAutoMovieMotionHumanForce.IResponse = {
      outcome: answered.outcome,
      start: answered.onset,
      ends: answered.onset + answered.span,
      braced: answered.braced,
      broken: answered.broken,
    };
    if (props.pivot === undefined) return read;
    const thrown: IHumanForceExchangeThrow = prepareHumanForceExchangeThrown(
      context,
      answered,
      props.pivot,
    );
    return {
      ...read,
      release: answered.broken + thrown.release,
      land: answered.broken + thrown.land,
    };
  }

  /**
   * A drawn body turned over the thrower's fulcrum and thrown: from the break
   * of the answer that began at `from`, the body, rigid in the pose it was
   * drawn to, turns about the thrower's region placed at the break from the
   * momentum the pull left, leaves it where its centre comes level with it,
   * and flies, its centre on the parabola from the release and its orientation
   * from the kept angular momentum, until its lowest joint reaches the floor.
   *
   * The part places the root and every joint from the break to the end, so
   * the base's planted feet give way there, with the contact window of `on`
   * borne on the thrower's fulcrum from the break to the release, and the
   * events `release` and `land`. A `respond` before it ends at the break.
   *
   * Refuses as `respond` refuses a drawn answer; with `participant` (axis
   * `by`) for a thrower the performance has not placed; with `parameter` (axis
   * `outcome`) when the swing stops before the vertical; and (axis `phases`)
   * when the landing falls after the phases end.
   *
   * Skill and seed change nothing.
   *
   * @param context The thrown body's context.
   * @param props The phases, the answer's start, the thrower and the regions.
   * @returns The part.
   */
  export function pivot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IPivot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const start: number = props.phases.time(props.start);
    const end: number = props.phases.end;
    const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
      context,
      start,
      "drawn",
    );
    const thrown: IHumanForceExchangeThrow = prepareHumanForceExchangeThrown(
      context,
      answered,
      props,
    );
    const broken: number = start + answered.broken;
    const land: number = broken + thrown.land;
    // Phases sized on `response` sum the same seconds in another order, so a
    // landing within rounding of their end is in them.
    if (land > end + 1e-9 * Math.max(1, end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "phases",
        value: end,
        feasible: {
          kind: "range",
          minimum: land,
          maximum: null,
          unit: "s",
        },
        reason: `the thrown body lands at ${land.toFixed(3)} s, after the phases end at ${end.toFixed(3)} s`,
        fix: "size the phases on `AutoMovieMotionHumanForce.response` with the fulcrum",
      });
    // The rigid body is the throw's alone: its joints hold the shape it was
    // drawn to, and its root follows the turn and the flight, keyed at the
    // break, the release, the landing and the end and as closely between as
    // the film's refinement needs.
    const path: (t: number) => IAutoMovieRigidTransform = preparePath(
      thrown,
      broken,
    );
    const keys: readonly IHumanPathKey[] = prepareKeyHumanPath(path)(
      placeHumanKeys({
        times: [broken, broken + thrown.release, land, end].filter(
          (time: number, i: number, times: readonly number[]): boolean =>
            i === 0 || time > times[i - 1]!,
        ),
        error: prepareHumanPathError(path),
      }),
    );
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start: broken,
          end,
          position: keys.map(
            (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
              type: key.type,
              time: key.time,
              value: key.point,
            }),
          ),
          rotation: keys.map(
            (key: IHumanPathKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type: key.type,
              time: key.time,
              value: key.rotation,
            }),
          ),
        }),
        ...(
          Object.entries(thrown.posture(0).joints) as [
            AutoMovieHumanoidBone,
            readonly [number, number, number],
          ][]
        ).map(
          ([bone, angles]: [
            AutoMovieHumanoidBone,
            readonly [number, number, number],
          ]): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              start: broken,
              end,
              bone,
              blend: "replace",
              angles: [
                {
                  type: "stop",
                  time: broken,
                  value: { x: angles[0], y: angles[1], z: angles[2] },
                },
              ],
            }),
        ),
      ],
      contacts: [
        {
          part: "back",
          kind: "bear",
          region: props.on ?? "abdomen",
          start: broken / end,
          end: (broken + thrown.release) / end,
          support: { kind: "person", subject: props.by, region: props.fulcrum },
        },
      ],
      events: [
        { name: "release", time: (broken + thrown.release) },
        { name: "land", time: land },
      ],
    });
  }

  /**
   * Read the impulse a body's pushes give it over a window, where it acts, and
   * the velocity it gives the whole body.
   *
   * Use it to size a reaction before planning one. Use `response` for a pull
   * through grips. A sustained push counts its force over the part of the window
   * it lasts, and an instantaneous one counts in the half-open window.
   * Push timestamps are film seconds. Pass explicit pushes for another performer.
   *
   * The impulse is world newton seconds. No push gives a zero impulse. Nothing
   * moves, and skill and seed change nothing.
   *
   * Modeled on Bullet `btRigidBody::applyImpulse`
   * (`src/BulletDynamics/Dynamics/btRigidBody.h` at
   * d3afe76132fc76b0f9b2359cbaef47a3766e7fbb).
   *
   * @param context The occurrence's context.
   * @param props The pushed performer, its pushes and the window.
   * @returns The impulse, or `parameter` (axis `end`) for a window that does not
   *   close after it opens, or `participant` (axis `subject`) for an absent one.
   */
  export function impulse(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IImpulseProps,
  ):
    | IAutoMovieMotionHumanForceImpulsed
    | IAutoMovieMotionHumanMeasureFailure {
    return readHumanPushImpulse(context, props);
  }

  /**
   * Read which way an impulse tips a body: to its front, back, left or right, by
   * the body's own heading.
   *
   * Use it to choose a fall or a step from `impulse`. A quarter reaches 45
   * degrees to each side of its axis. Nothing moves, and skill and seed change
   * nothing.
   *
   * Modeled on Godot `Basis::xform_inv` (`core/math/basis.h` at
   * 7c97c297793ce4711679491d34693a5719a79ebe).
   *
   * @param context The occurrence's context.
   * @param props The impulse and the second the heading is read.
   * @returns The quarter, its angle and the horizontal size, or `parameter`
   *   (axis `impulse`) for one with no horizontal part.
   */
  export function direction(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IDirectionProps,
  ):
    | IAutoMovieMotionHumanForceDirected
    | IAutoMovieMotionHumanMeasureFailure {
    const { impulse } = props;
    const size: number = Math.hypot(impulse.x, impulse.z);
    if (size === 0)
      return {
        success: false,
        kind: "parameter",
        axis: "impulse",
        value: impulse,
        feasible: null,
        reason: "a vertical or zero impulse has no heading on the floor",
        fix: "give the impulse a horizontal component",
      };
    const posture: IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context)(props.time ?? 0);
    const yaw: number = (posture.yaw * Math.PI) / 180;
    const left: number = impulse.x * Math.cos(yaw) - impulse.z * Math.sin(yaw);
    const ahead: number = impulse.x * Math.sin(yaw) + impulse.z * Math.cos(yaw);
    const degrees: number = (Math.atan2(left, ahead) * 180) / Math.PI;
    const angle: number = degrees === -180 ? 180 : degrees;
    const toward: IAutoMovieMotionHumanForceDirected["toward"] =
      Math.abs(angle) <= 45
        ? "front"
        : Math.abs(angle) >= 135
          ? "back"
          : angle > 0
            ? "left"
            : "right";
    return { success: true, toward, angle, size };
  }

  /**
   * Hold a stance against the force two performers exchange: a clinch, a tie-up,
   * a scrum's push or a contest of arms.
   *
   * Use it over a standing base for a body that gives no ground. Use `respond`
   * for a body drawn off balance, and `pull` for the one that pulls. The grips
   * themselves are `AutoMovieMotionHumanGrip.on` or
   * `AutoMovieMotionHumanReach.wrap`. The partner's act passes the reverse
   * direction and the same force.
   *
   * By `set` the feet stand along the force and the trunk leans until the weight
   * balances its moment about the base.
   *
   * Result: the root, the legs and the trunk, a plant per moved foot, and the
   * force on the partner. Skill and seed change nothing.
   *
   * Modeled on Drake `ComInPolyhedronConstraint`
   * (`multibody/inverse_kinematics/com_in_polyhedron_constraint.h` at
   * a09e1934c7efe9350ce61edb978375f6c9386862).
   *
   * @param context The occurrence's context.
   * @param props The partner, the force, where it acts, the stance and instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `partner`) for an
   *   absent partner: add it. `parameter` (axis `direction`) for one with no
   *   horizontal part: give one. `parameter` (axis `force`) for more than the
   *   stance holds, with the greatest force: widen the stance or lower it.
   *   `parameter` (axis `set`) for instants out of order: order `from`, `set`,
   *   `to`.
   * @todo Requires a prepared contact certificate for both performers' grip
   *   sites over the force window. A target point supplies the moment arm.
   */
  export function paired<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanForce.IPaired<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanForce.paired",
      [context, props],
    );
  }

  /**
   * The centre's state along a constant pull, read at a second.
   *
   * The centre moves `x(t) = (F / M ω²)(cosh ωt - 1)` along the pull at the
   * speed `x'(t) = (F / M ω) sinh ωt`; its extrapolated centre is `x + x' /
   * ω`. Negative seconds read the rest state.
   *
   * Use it to read how far a pull has drawn a body by a second, to check or
   * stage a pull; `respond` applies it to a body. Refusals: none. Skill and
   * seed change nothing.
   *
   * @param props The partner's mass, its eigenfrequency and the pull.
   * @returns The reader, at `t` seconds since the pull started: the offset in
   *   metres, the speed in metres per second and the extrapolated offset in
   *   metres, all along the pull.
   */
  export function prepareDrawn(
    props: Pick<
      IAutoMovieMotionHumanForce.IDrawnProps,
      "mass" | "frequency" | "force"
    >,
  ): (t: number) => IAutoMovieMotionHumanForce.IDrawnResult {
    return prepareHumanForceExchangeDrawn(props);
  }

  /**
   * The constant horizontal pull that breaks a base at a declared instant.
   *
   * The pull is `F = e M ω² / (e^{ωT} - 1)`, at which the extrapolated centre
   * reaches the base's edge `e` at `T`.
   *
   * Use it to choose the force `pull` takes so a base breaks on a beat;
   * `unbalance` does this from a partner where the performance places it.
   *
   * Refuses with `parameter` when the mass, the frequency, the edge or the
   * instant is not positive, naming the first at fault. Skill and seed change
   * nothing.
   *
   * @param props The partner's mass, its eigenfrequency, the base's extent
   *   along the pull and the instant.
   * @returns Newtons.
   */
  export function breaking(
    props: IAutoMovieMotionHumanForce.IBreakingProps,
  ): number {
    const { mass, frequency, edge, duration: seconds } = props;
    const positive: readonly {
      axis: string;
      value: number;
      unit: string;
    }[] = [
      { axis: "mass", value: mass, unit: "kg" },
      { axis: "frequency", value: frequency, unit: "1/s" },
      { axis: "edge", value: edge, unit: "m" },
      { axis: "seconds", value: seconds, unit: "s" },
    ];
    for (const { axis, value, unit } of positive)
      if (value <= 0)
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
          reason: `a pull breaks a base only with a positive ${axis}`,
          fix: `give a positive ${axis}`,
        });
    return (
      (edge * mass * frequency * frequency) / Math.expm1(frequency * seconds)
    );
  }

  /**
   * When a constant pull breaks a base: the inverse of `breaking`.
   *
   * The instant is `T = ln(1 + e M ω² / F) / ω`.
   *
   * Refusals: none. Skill and seed change nothing.
   *
   * @param props The partner's mass, its eigenfrequency, the base's extent
   *   along the pull and the pull.
   * @returns Seconds since the pull began; `Infinity` for a pull of zero or
   *   less, which never breaks the base.
   */
  export function broken(
    props: IAutoMovieMotionHumanForce.IBrokenProps,
  ): number {
    const { mass, frequency, edge, force } = props;
    if (force <= 0) return Number.POSITIVE_INFINITY;
    return (
      Math.log1p((edge * mass * frequency * frequency) / force) / frequency
    );
  }

  /**
   * How far a resisting partner's centre of pressure moves toward a pull.
   *
   * The shift is the pull's moment at grip height over the weight, `F h / (M
   * g)`, by static moment balance.
   *
   * Use it to check whether a partner can resist a pull before stating
   * `respond`'s outcome. Refusals: none. Skill and seed change nothing.
   *
   * @param props The partner's mass, the pull, the grip's height, the base's
   *   extent along the pull and the gravity.
   * @returns Metres toward the pull, or null when the shift passes the base's
   *   extent, where no counter-lean resists.
   */
  export function resisted(
    props: IAutoMovieMotionHumanForce.IResistedProps,
  ): number | null {
    const gravity: number = props.gravity ?? AutoMovieEngineGravity.STANDARD;
    const shift: number = (props.force * props.height) / (props.mass * gravity);
    return shift <= props.edge ? shift : null;
  }
}

/*
 * A pull's direction on the floor, unit; refused with no horizontal part.
 */
function horizontal(direction: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(direction.x, direction.z);
  if (length <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "direction",
      value: `${direction.x} ${direction.y} ${direction.z}`,
      reason: "a pull through grips draws its partner along the floor",
      fix: "give a direction with a horizontal part",
    });
  return { x: direction.x / length, y: 0, z: direction.z / length };
}

/*
 * Where the thrown body is at a second of the action.
 */
function preparePath(
  thrown: IHumanForceExchangeThrow,
  broken: number,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
      turnHumanPosture(thrown.posture(t - broken));
    return { position: turned.position, rotation: turned.rotation };
  };
}
