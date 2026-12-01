import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanDefenceOutcome,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanMeasureFailure,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionHumanWeaponIncoming,
  IAutoMovieMotionWeaponContact,
  IAutoMovieMotionWeaponPath,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { HumanWeaponStop } from "../compose/internal/HumanWeaponStop";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import type { HumanWeaponTrajectory } from "../compose/internal/HumanWeaponTrajectory";
import {
  humanWeaponArm,
  humanWeaponAxis,
  humanWeaponCapsules,
  humanWeaponFrames,
  humanWeaponLeg,
} from "../compose/internal/HumanWeapon";
import type { IHumanWeaponChain } from "../compose/internal/HumanWeapon";
import { humanWeaponDefenceDecide } from "../compose/internal/HumanWeaponDefence";
import {
  humanWeaponGirthArmRadii,
  humanWeaponGirthLegRadii,
} from "../compose/internal/HumanWeaponGirth";
import type { IHumanWeaponRide } from "../compose/internal/IHumanWeaponRide";
import { humanWeaponRideCreate } from "../compose/internal/HumanWeaponRide";
import type { IHumanWeaponStop } from "../compose/internal/IHumanWeaponStop";
import { humanWeaponTableReader } from "../compose/internal/HumanWeaponTable";

/**
 * Weapons in contact between performers: a strike driven onto a target, a
 * striking surface offered to the performance's joint contact resolution, the
 * stopped weapon's ride on the body it met, a feint's timing and a defence's
 * outcome.
 *
 * The performance sweeps every offered weapon of every performer on one clock
 * (`IAutoMovieMotionHumanActionPlan.weapons`) and commits each weapon's first
 * contact with another performer (`IAutoMovieMotionHumanActionPlan.stop`). A
 * law never scans for contacts itself, so two strikes thrown at once each meet
 * whichever limb or head is first in their way.
 */
export namespace AutoMovieMotionHumanWeapon {
  /**
   * Offer a striking limb to the joint contact resolution over a window, and
   * ride the stopped limb on the body it meets.
   *
   * The weapon is a chain of three tapered capsules whose radii are the body's
   * girths at each joint: an arm's upper arm, forearm and fist (its axis ends
   * one forearm radius behind the knuckles), or a leg's thigh, shin and foot
   * (to the ball). Capsule ids are `<limb>.<segment>`, as in `rightArm.fist`,
   * unique in the act. The axis ends are read on the act's free trajectory: the
   * act's posture without this part's ride, which is what the figure shows
   * until a stop is committed. The weapon is live from `from` until `to` plus
   * the settling tail of the defaults key `weapon.tail`, which the part
   * reports.
   *
   * From a committed stop, a `contact`-stage modifier named `weapon.<limb>`
   * carries the limb's goal out along the contact normal by what the met
   * segment has advanced since the stop, never inward: a frictionless one-sided
   * contact. It reads the met body two resolution steps late, so two riding
   * performers never read each other cyclically. A weapon that meets nothing
   * follows its free trajectory. The part names no event; the law's phases name the
   * contact.
   *
   * Skill and seed change nothing: the weapon follows the act's trajectory.
   *
   * @param context The occurrence's context.
   * @param props The phases, the weapon, the window and the record.
   * @returns The part: one weapon and its ride modifier.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `to`) when the
   *   window closes at or before its opening: name a closing instant after the
   *   opening one.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function offer<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IOffer<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const opened: number = props.phases.at(props.from);
    const closed: number = props.phases.at(props.to);
    if (closed <= opened)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: {
          kind: "range",
          minimum: opened,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the weapon's window closes at ${closed.toFixed(3)} s, not after it opens at ${opened.toFixed(3)} s`,
        fix: "name a closing instant after the opening one",
      });
    const tail: IAutoMovieMotionHumanDefault.IValued =
      AutoMovieMotionHumanDefaults.value(context, { key: "weapon.tail" });
    const limb: AutoMovieHumanLimb = props.weapon.limb;
    const side: AutoMovieHumanSide = SIDES[limb];
    const leg: boolean = LEGS[limb];
    const name: string = `weapon.${limb}`;
    const duration: number = props.phases.duration;
    const frames: ReturnType<typeof humanWeaponFrames> = humanWeaponFrames(
      context.body,
      limb,
    );

    // The act's free trajectory, handed over when the act reads the capsules; the
    // record object changes with it, so ends posed on one trajectory are never
    // kept for another.
    let reader: IAutoMovieMotionHumanPrimitive.Reader | undefined;
    let record: object = {};
    const trajectory: HumanWeaponTrajectory = (
      seconds: number,
      channels?: Parameters<HumanWeaponTrajectory>[1],
      resolution?: Parameters<HumanWeaponTrajectory>[2],
      projection?: Parameters<HumanWeaponTrajectory>[3],
    ): IAutoMovieMotionHumanPosture =>
      reader!(
        Math.min(duration, Math.max(0, seconds - context.start)),
        channels,
        resolution,
        projection?.(),
      );
    function ends(
      seconds: number,
      near?: Parameters<typeof humanWeaponArm>[4],
      kept?: Parameters<typeof humanWeaponArm>[5],
    ): IAutoMovieVector3[] {
      return leg
        ? humanWeaponLeg(
            context.body,
            trajectory,
            side,
            seconds,
            near,
            kept,
            frames,
          )
        : humanWeaponArm(
            context.body,
            trajectory,
            side,
            seconds,
            near,
            kept,
            frames,
          );
    }
    const chain: IHumanWeaponChain = {
      ids: (leg ? LEG_SEGMENTS : ARM_SEGMENTS).map(
        (segment: string): string => `${limb}.${segment}`,
      ),
      limb,
      radii: leg
        ? humanWeaponGirthLegRadii(context.body)
        : humanWeaponGirthArmRadii(context.body),
      from: context.start + opened,
      to: context.start + closed + (tail.value as number),
      ends: (seconds: number): IAutoMovieVector3[] => ends(seconds),
      read: humanWeaponTableReader(
        (
          seconds: number,
          near: Parameters<typeof humanWeaponArm>[4],
          kept: NonNullable<Parameters<typeof humanWeaponArm>[5]>,
        ): IAutoMovieVector3[] => ends(seconds, near, kept),
      ),
      on: (): object => record,
    };
    const stop: IHumanWeaponStop = HumanWeaponStop(
      (met: IAutoMovieMotionWeaponContact): IHumanWeaponRide =>
        humanWeaponRideCreate({
          other: (): IAutoMovieMotionHumanPerformerReader =>
            context.performer(met.against),
          stop: met.seconds,
          goal: (seconds: number): IAutoMovieVector3 =>
            trajectory(seconds).limbs[limb]!.point,
          axis: (
            seconds: number,
          ): readonly [IAutoMovieVector3, IAutoMovieVector3] =>
            humanWeaponAxis(chain, met.weapon, seconds),
        }),
    );
    const ride: IAutoMovieMotionHumanModifier = {
      name,
      stage: "contact",
      channels: [limb],
      influence: { from: opened, to: duration, rise: 0, fall: 0, peak: 1 },
      prepare: (): void => stop.prepare(),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture =>
        stop.carry(write.posture, limb, context.start + write.seconds),
    };
    const weapon: IAutoMovieMotionHumanAuthoring.IWeapon = {
      rides: [name],
      capsules: (
        free: IAutoMovieMotionHumanPrimitive.Reader,
      ): readonly IAutoMovieMotionWeaponPath[] => {
        reader = free;
        record = {};
        return humanWeaponCapsules(chain);
      },
      stop: (events: readonly IAutoMovieMotionWeaponContact[]): void => {
        stop.stop(events);
      },
      ...(props.record === undefined ? {} : { record: props.record }),
    };
    return {
      primitives: [],
      modifiers: [ride],
      events: [],
      claims: [],
      defaults: [tail.use],
      leans: [],
      attachments: [],
      weapons: [weapon],
    };
  }

  /**
   * A strike's delivery re-timed as a feint: the delivery shown to a share,
   * then returned in the same time.
   *
   * The phases are `delivery` from the start and `shown` from the shown end,
   * which the act may name as its decisive instant. Both keep their lengths:
   * the delivery is already the performer's, timed by the law. A feint offers
   * no weapon.
   *
   * Skill and seed change nothing beyond the delivery's own timing.
   *
   * @param context The occurrence's context.
   * @param props The full delivery's time and the share shown.
   * @returns The feint's phases: `start`, `delivery`, `shown` and `end`.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `share`) for a
   *   share outside (0, 1): give a share between 0 and 1, such as 0.4.
   */
  export function feint(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IFeint,
  ): IAutoMovieMotionHumanPhases<FeintInstant> {
    if (props.share <= 0 || props.share >= 1)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "share",
        value: props.share,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: 1,
          unit: "",
          open: "both",
        },
        reason: "a feint shows part of a delivery, neither none nor all of it",
        fix: "give a share between 0 and 1",
      });
    const shown: number = props.share * props.delivery;
    return AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "delivery", length: shown, fixed: true },
        { name: "shown", length: shown, fixed: true },
      ],
    });
  }

  /**
   * Whether a defence is in time, late or fails against one strike, decided
   * from the two performers' timing before any geometry.
   *
   * The defender starts at `launch + RT - lead × telegraph`, with `RT` a simple
   * reaction time drawn from the defender's skill and `lead` the anticipation
   * it buys. The margin `hit - (start + movement)` is in time at zero or more,
   * late down to half the movement time, and a failure below. A forced outcome
   * draws the margin inside the forced band and the band that plausible
   * reaction times and leads reach, stretching the attack within its allowed
   * band first.
   *
   * Use it to decide whether a defender's block or evasion is in time before
   * laying its phases; `block` and `evade` then place the defence.
   *
   * Variation: without `forced`, the outcome follows the defender's simple
   * reaction time (an ex-Gaussian law, Liu et al. 2018) and the anticipation
   * its reading of the telegraph buys, both read at the defender's skill as
   * Variation ranges. Whether a forced outcome is refused is decided on the
   * whole plausible band of timings, never on one draw, so a refusal does not
   * depend on the seed.
   *
   * @param context The defender's context: its skill and its seeded stream.
   * @param props The strike's timing, the defence's movement time and the
   *   forced outcome.
   * @returns The decision.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `outcome`) when no
   *   plausible timing at any allowed stretch reaches the forced outcome, with
   *   `feasible` the outcomes it reaches: force one of those, or change the
   *   attack's telegraph or the defender's proficiency. `parameter` (axis
   *   `attack.hit`) for a contact at or before the launch: give a contact
   *   after it; (axis `movement`) for a movement time not above 0: give one in
   *   seconds; (axis `attack.telegraph`) outside [0, 1]: give one in [0, 1];
   *   (axis `attack.stretch`) for a band that does not hold 1: give a low end
   *   at or below 1 and a high end at or above 1.
   */
  export function defend(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IDefend,
  ): IAutoMovieMotionHumanDefenceOutcome.IDecision {
    return humanWeaponDefenceDecide(
      {
        launch: props.attack.launch,
        hit: props.attack.hit,
        telegraph: props.attack.telegraph,
        movement: props.movement,
        skill: context.skill,
        ...(props.attack.stretch === undefined
          ? {}
          : { stretch: props.attack.stretch }),
      },
      context.random("defence"),
      props.forced,
    );
  }

  /**
   * A strike: the limb's effector driven onto the target at speed and back,
   * its contact decided by the outcome.
   *
   * The path is `AutoMovieMotionHumanReach.strike`'s, as one minimum-jerk unit
   * that lands past its peak (`IAutoMovieMotionHumanReach.IStrike.impact`): the
   * contact speed is `peak` read at the performer's skill times `impact`, and
   * the unit's run toward the contact takes half the time from `from` to `at`,
   * or less where the effector's travel to the target is shorter, so the
   * follow-through is the rest of that same unit. The goal is the target
   * moved on its tangent plane by `aim` and the landing scatter, read live:
   *
   * - `land` and `stop`: on the target, where `stop` also offers the limb
   *   (`offer`) from `from` to `at` with the strike's record.
   * - `graze`: one effector width beside the aim, across the strike's line.
   * - `miss`: `clearance` out along the target's normal.
   * - `feint`: the limb is reached, not struck, to the point `share` of its
   *   travel along the line, held there at `at` and taken back by `to`
   *   (`AutoMovieMotionHumanReach.arm` or `leg`).
   *
   * The event at `at` is `contact`, `passed` for a miss, or `shown` for a
   * feint.
   *
   * Use it for a punch, kick, elbow, knee or head butt, or a held weapon's
   * blow; for a defence use `block` or `evade`.
   *
   * Variation: the contact speed reads `peak` on the `speed` axis; the landing
   * scatters by one draw of the performer's endpoint scatter over the travel
   * (`AutoMovieMotionHumanVariation.accuracy`, keyed `weapon.aim`), a miss
   * keeping only the outward part of its normal draw; every check reads the
   * authored values before any draw.
   *
   * @param context The occurrence's context.
   * @param props The strike.
   * @returns The part: the limb's path, its event and, for a `stop`, its
   *   weapon.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, each with its fix:
   *   (axis `from`) unless `from`, `at` and `to` run in order: order them;
   *   (axis `limb`) for a limb surface with no limb: name the limb, or strike
   *   with the head; (axis `effector`) for a surface the limb does not carry:
   *   name one of its surfaces, or for a `stop` with a held weapon: use
   *   `land`; (axis `through`) for a drive not into the surface (-Y): point it
   *   into the surface; (axis `outcome`) for a head strike that stops or
   *   grazes: use `land`; (axis `outcome.share`) for a feint share outside
   *   (0, 1): show part of the delivery; (axis `outcome.clearance`) for a miss
   *   gap not above 0: state it in metres; (axis `impact`) outside (0, 1]:
   *   state the share of peak speed it lands at; (axis `to`) when the
   *   follow-through outruns the return: move the return later. As
   *   `AutoMovieMotionHumanReach.strike` refuses the path.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IStrike<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.tracking === "corrected" || props.tracking === "launch")
      return pendingAuthoringMember(
        `AutoMovieMotionHumanWeapon.strike (${props.tracking})`,
        [context, props],
      );
    const from: number = props.phases.at(props.from);
    const at: number = props.phases.at(props.at);
    const to: number = props.phases.at(props.to);
    if (!(from < at && at < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: `${props.from} ${props.at} ${props.to}`,
        reason: `a strike needs its launch, contact and return in that order (${from}, ${at}, ${to} s)`,
        fix: "name instants with from before at and at before to",
      });
    if (props.effector?.type === "head")
      return headed(context, props, props.effector, from, at, to);
    if (props.limb === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "limb",
        value: null,
        feasible: {
          kind: "alternatives",
          values: ["leftArm", "rightArm", "leftLeg", "rightLeg"],
        },
        reason: "a strike with a limb's surface names the limb",
        fix: "name the striking limb, or strike with the head",
      });
    const limb: AutoMovieHumanLimb = props.limb;
    const side: AutoMovieHumanSide = SIDES[limb];
    const leg: boolean = LEGS[limb];
    const effector: IAutoMovieMotionHumanEffector =
      props.effector ?? (leg ? { type: "foot", side } : { type: "hand", side });
    if (!carries(leg, side, effector))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "effector",
        value: effector.type,
        feasible: {
          kind: "alternatives",
          values: leg
            ? ["foot", "knee", "shin"]
            : ["hand", "elbow", "forearm", "held"],
        },
        reason: `the ${limb} strikes with its own surfaces, not a ${effector.type}${"side" in effector ? ` on the ${effector.side}` : ""}`,
        fix: `name a surface of the ${limb}`,
      });
    if (props.outcome.type === "stop" && effector.type === "held")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "effector",
        value: effector.type,
        feasible: { kind: "alternatives", values: ["hand", "elbow", "forearm"] },
        reason: "a stopped strike offers its limb's capsules as the weapon, and a held weapon has none yet",
        fix: "use land, whose contact is authored, for a held weapon's blow",
      });
    const through: IAutoMovieVector3 = props.through ?? STRAIGHT;
    if (!(AutoMovieEngineVector3.length(through) > 0 && through.y < 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "through",
        value: `${through.x} ${through.y} ${through.z}`,
        reason: "a strike drives into its target's surface, along the frame's -Y",
        fix: "point the direction into the surface; -Y is straight on",
      });
    const outcome: IAutoMovieMotionHumanWeapon.IOutcome = props.outcome;
    if (outcome.type === "feint" && !(outcome.share > 0 && outcome.share < 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome.share",
        value: outcome.share,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
        reason: "a feint shows part of a delivery, neither none nor all of it",
        fix: "show part of the delivery, such as 0.4",
      });
    if (outcome.type === "miss" && !(outcome.clearance > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "outcome.clearance",
        value: outcome.clearance,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "m",
          open: "minimum",
        },
        reason: "a miss passes clear of its target by a positive gap",
        fix: "state the gap in metres, such as 0.15 across a face",
      });
    const defaults: IAutoMovieMotionHumanDefault.IUse[] = [];
    const impact: number = (() => {
      if (props.impact !== undefined) return props.impact;
      const valued: IAutoMovieMotionHumanDefault.IValued =
        AutoMovieMotionHumanDefaults.value(context, {
          key: leg ? "strike.impactSpeed.leg" : "strike.impactSpeed.arm",
        });
      defaults.push(valued.use);
      return valued.value as number;
    })();
    if (!(impact > 0 && impact <= 1))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "impact",
        value: impact,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "minimum" },
        reason: "the contact speed is a share of the peak above 0 and at most 1",
        fix: "state the share of the peak speed the strike lands at, such as 0.78 for a straight punch or 0.55 for a roundhouse kick",
      });

    // The run toward the contact, on the nominal target: one minimum-jerk
    // unit whose speed has fallen to the impact share at the contact share
    // `u_c` of its time, so its time `T` and length `1.875 D / T = peak` fix
    // the follow-through as the unit's rest past the contact. The
    // follow-through stays within the limb's reach past the contact (its
    // slack there), so a target near full reach lands with a shorter one.
    const measured: IAutoMovieMotionHumanReach.IMeasured =
      AutoMovieMotionHumanReach.measure(context, {
        limb,
        side,
        target: props.target,
        seconds: at,
        effector,
      });
    const travel: number = measured.travel;
    // The follow-through is judged on the peak read at the skill with no
    // draw, so the refusal never depends on the seed.
    const nominal: number = AutoMovieMotionHumanVariation.quantity(context, {
      range: {
        key: props.peak.key,
        novice: props.peak.novice,
        elite: props.peak.elite,
        unit: props.peak.unit,
        source: props.peak.source,
        ...(props.peak.axis === undefined ? {} : { axis: props.peak.axis }),
      },
    }).value;
    const contact: number = (1 + Math.sqrt(1 - Math.sqrt(impact))) / 2;
    const covered: number =
      AutoMovieEngineMotionSampling.minimumJerkShare(contact);
    // The follow-through at a peak speed, metres, and the unit's time from it.
    // A target the entry posture reaches bounds it by the limb's slack there,
    // no shorter than the contact's own tolerance (the defaults'
    // `contact.point`); a target beyond it is brought in by another part of
    // the act (a step, a lean), whose posture at the contact is not known
    // here, so its follow-through is the unit's own.
    const tolerance: IAutoMovieMotionHumanDefault.INumbered | undefined =
      measured.slack > 0
        ? AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" })
        : undefined;
    if (tolerance !== undefined) defaults.push(tolerance.use);
    const room: number =
      tolerance === undefined
        ? Infinity
        : Math.max(measured.slack, tolerance.value);
    const follow = (peak: number): number =>
      Math.min(
        (Math.min(
          (at - from) / (2 * contact),
          (1.875 * travel) / (peak * covered),
        ) *
          peak *
          (1 - covered)) /
          1.875,
        room,
      );
    const unit = (peak: number): number =>
      (1.875 * follow(peak)) / (peak * (1 - covered));
    if (!(at + (1 - contact) * unit(nominal) < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: {
          kind: "range",
          minimum: at + (1 - contact) * unit(nominal),
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the follow-through runs until ${(at + (1 - contact) * unit(nominal)).toFixed(3)} s, past the return at ${to.toFixed(3)} s`,
        fix: "move the return later",
      });
    const peak: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: props.peak });
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [peak.use];

    // The landing: the aim and one draw of the endpoint scatter over the
    // travel on the tangent plane, with a miss's outward draw on the normal.
    const accurate: IAutoMovieMotionHumanVariation.IAccurate =
      AutoMovieMotionHumanVariation.accuracy(context, {
        distance: travel,
        target: 0,
      });
    variations.push(...accurate.uses);
    const drawn: IAutoMovieMotionHumanVariation.IOffsetted =
      AutoMovieMotionHumanVariation.offset(context, {
        key: "weapon.aim",
        deviation: accurate.scatter,
        bound: Infinity,
        dimensions: outcome.type === "miss" ? 3 : 2,
      });
    variations.push(drawn.use);
    const aim: IAutoMovieMotionHumanWeapon.IAim = props.aim ?? { x: 0, z: 0 };
    // A graze passes one effector width beside the aim: the end segment's
    // girth across, twice its capsule's radius.
    const radii: ReturnType<typeof humanWeaponGirthArmRadii> = leg
      ? humanWeaponGirthLegRadii(context.body)
      : humanWeaponGirthArmRadii(context.body);
    const place: IAutoMovieVector3 = landing(
      outcome,
      through,
      travel,
      2 * Math.max(...radii[2]),
      {
        x: aim.x + (outcome.type === "feint" ? 0 : drawn.offset[0]!),
        y: 0,
        z: aim.z + (outcome.type === "feint" ? 0 : drawn.offset[1]!),
      },
      drawn.offset[2] ?? 0,
    );
    const aimed: IAutoMovieMotionFrameTarget = {
      type: "offset",
      of: props.target,
      transform: { position: place, rotation: IDENTITY },
    };
    const goal: IAutoMovieMotionHumanEffectorGoal = {
      effector,
      target: aimed,
      track: "live",
    };

    // A feint is a reach to the shown point and back, never a strike.
    if (outcome.type === "feint") {
      const reached: IAutoMovieMotionHumanAuthoring.IPart = leg
        ? AutoMovieMotionHumanReach.leg(context, {
            phases: props.phases,
            side,
            stages: [{ type: "goal", goal, at: props.at }],
            from: props.from,
            back: props.to,
            ...(props.bend === undefined ? {} : { knee: props.bend }),
          })
        : AutoMovieMotionHumanReach.arm(context, {
            phases: props.phases,
            side,
            stages: [{ type: "goal", goal, at: props.at }],
            from: props.from,
            back: props.to,
            ...(props.bend === undefined ? {} : { elbow: props.bend }),
          });
      return joined([
        reached,
        AutoMovieMotionHumanAuthoring.part({
          events: [{ name: "shown", share: at / props.phases.duration }],
          defaults,
          variations,
        }),
      ]);
    }
    const path: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanReach.strike(context, {
        phases: props.phases,
        limb,
        side,
        goal,
        drive: { type: "speed", speed: peak.value * impact },
        impact,
        through,
        follow: follow(peak.value),
        from: props.from,
        at: props.at,
        to: props.to,
        ...(props.bend === undefined ? {} : { bend: props.bend }),
        ...(props.windup === undefined ? {} : { windup: props.windup }),
      });
    const shown: IAutoMovieMotionHumanAuthoring.IPart =
      outcome.type === "miss"
        ? {
            ...path,
            events: path.events.map(
              (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent =>
                event.name === "contact" ? { ...event, name: "passed" } : event,
            ),
          }
        : path;
    const own: IAutoMovieMotionHumanAuthoring.IPart =
      AutoMovieMotionHumanAuthoring.part({ defaults, variations });
    if (outcome.type !== "stop") return joined([shown, own]);

    // A stop offers the limb and records the strike, with the committed
    // contact's second read from the weapon's stop.
    let met: number | undefined;
    const record = (): IAutoMovieMotionHumanStrikingRecord.IRecord => {
      const planned: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
        target: aimed,
        seconds: at,
      }).position;
      return {
        limb: ENDS[limb],
        offset: AutoMovieEngineVector3.subtract(
          planned,
          AutoMovieMotionHumanFrame.at(context, {
            target: props.target,
            seconds: at,
          }).position,
        ),
        planned,
        // `Reach.strike` refuses a goal beyond the limb, so the planned
        // contact is reached.
        reached: planned,
        status: "reached",
        stop: (seconds: number): number | undefined =>
          met !== undefined && met <= seconds ? met : undefined,
      };
    };
    const offered: IAutoMovieMotionHumanAuthoring.IPart = offer(context, {
      phases: props.phases,
      weapon: { type: "limb", limb },
      from: props.from,
      to: props.at,
      record,
    });
    return joined([
      shown,
      own,
      {
        ...offered,
        weapons: (offered.weapons ?? []).map(
          (
            weapon: IAutoMovieMotionHumanAuthoring.IWeapon,
          ): IAutoMovieMotionHumanAuthoring.IWeapon => ({
            ...weapon,
            stop: (events: readonly IAutoMovieMotionWeaponContact[]): void => {
              met = events[0]?.seconds;
              weapon.stop(events);
            },
          }),
        ),
      },
    ]);
  }

  /**
   * Block a placed strike: a glove, a forearm, an elbow or a shin brought onto
   * its line and back to the guard.
   *
   * Use it once `defend` gave the second the defence starts. Use `evade` to take
   * the head off the line, and `AutoMovieMotionHumanReach.arm` to touch a point
   * that no strike drives at. The command reads the line itself, so the act
   * states no goal.
   *
   * At `from` it reads the attacker's moving limb and its line to the struck
   * region, and lays the blocking segment across that line by `at`. The struck
   * guard gives by `yield` and holds. The strike's own contact is decided by the
   * attacker's `stop`.
   *
   * Result: the arms, or the leg and the hips for `check`, and a contact window
   * on the blocking segment. Its events are `set` at `at` and `recover` at `to`.
   * It reports the defaults `contact.touch` and `reach.margin`.
   *
   * Skill sets the yield and the recovery. The seed changes nothing.
   *
   * Modeled on fcl `continuousCollide`
   * (`include/fcl/narrowphase/continuous_collision.h` at
   * ae86ecde788086110f8a4cea54ae1949df8a21d3). The kinds are the IBA coaching
   * manual's, pp. 57 to 67.
   *
   * @param context The defender's context.
   * @param props The strike, the kind of block and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `against`) for an
   *   anchor that names no earlier strike: place it first. `parameter` (axis
   *   `kind`) for a block that cannot meet the strike's region or limb, with the
   *   ones that can. `parameter` (axis `at`) for instants out of order. `reach`
   *   (axis `against`) for a line beyond the blocking limb: step or turn first.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function block<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IBlock<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanWeapon.block",
      [context, props],
    );
  }

  /**
   * Evade a placed strike: the head slipped aside, rolled under or swayed back
   * off its line, and back to the guard.
   *
   * Use it once `defend` gave the second the defence starts. Use `block` to meet
   * the strike, and `AutoMovieMotionHumanDuck.under` for an edge that is not a
   * strike. The feet stay, so add a step of the act's own to leave the line.
   *
   * The head keeps `margin` beyond its own radius and the striking surface's from
   * the line. `slip` goes outside the striking arm through the knees and a lean,
   * `roll` goes below the line, and `sway` leans over the rear foot.
   *
   * Result: the root, the legs, the trunk and the head, and the events `clear`
   * at `at` and `recover` at `to`. It reports the default `duck.margin`.
   *
   * Skill sets the recovery. The seed changes nothing.
   *
   * Modeled on Drake `PointToLineDistanceConstraint`
   * (`multibody/inverse_kinematics/point_to_line_distance_constraint.h` at
   * a09e1934c7efe9350ce61edb978375f6c9386862). The kinds are the IBA coaching
   * manual's, pp. 57 to 67.
   *
   * @param context The defender's context.
   * @param props The strike, the kind of evasion, the margin and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `against`) for an
   *   anchor that names no earlier strike: place it first. `parameter` (axis
   *   `at`) for instants out of order. `reach` (axis `margin`) for a line the
   *   knees and the lean cannot clear, with the greatest margin: step off it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function evade<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IEvade<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanWeapon.evade",
      [context, props],
    );
  }

  /**
   * Read a placed strike as its target sees it at a second: who throws it, with
   * which limb, at which region, along which line and when.
   *
   * Use it to size a defence: pass its `attack` to `defend`, then give the same
   * anchor to `block` or `evade`. Times are film seconds, and points are world
   * metres. Nothing moves, and skill and seed change nothing.
   *
   * Modeled on fcl `ContinuousCollisionRequest`
   * (`include/fcl/narrowphase/continuous_collision_request.h` at
   * ae86ecde788086110f8a4cea54ae1949df8a21d3).
   *
   * @param context The defender's context.
   * @param props The strike's anchor and the second read.
   * @returns The strike, or why there is none. `participant` (axis `against`)
   *   for an anchor that names no earlier strike on this performer. `parameter`
   *   (axis `seconds`) for a second outside its delivery, with that window.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function incoming(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanWeapon.IRead,
  ):
    | IAutoMovieMotionHumanWeaponIncoming
    | IAutoMovieMotionHumanMeasureFailure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanWeapon.incoming",
      [context, props],
    );
  }
}

/*
 * A head strike (`AutoMovieMotionHumanWeapon.strike` with a head effector): the
 * head point carried onto its goal by the trunk's hinge about the hips
 * (`AutoMovieMotionHumanTrunk.lean`'s `within`), full from `at`, released by
 * `to`; `contact`, `passed` or `shown` at `at`. A stop and a graze are refused:
 * a head offers no limb capsules, and a graze needs an effector width.
 */
function headed<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWeapon.IStrike<Instant>,
  effector: IAutoMovieMotionHumanEffectorHead,
  from: number,
  at: number,
  to: number,
): IAutoMovieMotionHumanAuthoring.IPart {
  const outcome: IAutoMovieMotionHumanWeapon.IOutcome = props.outcome;
  if (outcome.type === "stop" || outcome.type === "graze")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome",
      value: outcome.type,
      feasible: { kind: "alternatives", values: ["land", "miss", "feint"] },
      reason: `a head strike cannot ${outcome.type}: the head offers no limb capsules to the contact resolution and no width to glance by`,
      fix: "use land, whose contact is authored, for a head butt",
    });
  if (outcome.type === "feint" && !(outcome.share > 0 && outcome.share < 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome.share",
      value: outcome.share,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "", open: "both" },
      reason: "a feint shows part of a delivery, neither none nor all of it",
      fix: "show part of the delivery, such as 0.4",
    });
  if (outcome.type === "miss" && !(outcome.clearance > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "outcome.clearance",
      value: outcome.clearance,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "m", open: "minimum" },
      reason: "a miss passes clear of its target by a positive gap",
      fix: "state the gap in metres, such as 0.15 across a face",
    });
  const through: IAutoMovieVector3 = props.through ?? STRAIGHT;
  const aim: IAutoMovieMotionHumanWeapon.IAim = props.aim ?? { x: 0, z: 0 };
  // The head's travel to the target, the distance its feint shares.
  const travel: number = AutoMovieEngineVector3.distance(
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: "head" },
      seconds: from,
    }).position,
    AutoMovieMotionHumanFrame.at(context, {
      target: props.target,
      seconds: at,
    }).position,
  );
  const place: IAutoMovieVector3 = landing(
    outcome,
    through,
    travel,
    0,
    { x: aim.x, y: 0, z: aim.z },
    0,
  );
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector,
    target: {
      type: "offset",
      of: props.target,
      transform: { position: place, rotation: IDENTITY },
    },
    track: "live",
  };
  const lean: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanTrunk.lean(context, {
      phases: props.phases,
      from: props.from,
      to: props.to,
      rise: at - from,
      fall: to - at,
      within: [goal],
    });
  const name: string =
    outcome.type === "miss"
      ? "passed"
      : outcome.type === "feint"
        ? "shown"
        : "contact";
  return joined([
    lean,
    AutoMovieMotionHumanAuthoring.part({
      events: [{ name, share: at / props.phases.duration }],
    }),
  ]);
}

/*
 * Where a strike's goal lies in its target's frame: the aim and scatter on the
 * tangent plane, and per outcome one effector width across the line for a
 * graze, the clearance and the outward draw along the normal for a miss, or
 * the share of the travel back along the line for a feint.
 */
function landing(
  outcome: IAutoMovieMotionHumanWeapon.IOutcome,
  through: IAutoMovieVector3,
  travel: number,
  width: number,
  tangent: IAutoMovieVector3,
  normal: number,
): IAutoMovieVector3 {
  if (outcome.type === "miss")
    return { ...tangent, y: outcome.clearance + Math.abs(normal) };
  if (outcome.type === "feint")
    return AutoMovieEngineVector3.add(
      tangent,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(through),
        -(1 - outcome.share) * travel,
      ),
    );
  if (outcome.type !== "graze") return tangent;

  // Across the line: square to the strike's run along the tangent plane, or
  // along the frame's +X for a strike straight on.
  const run: number = Math.hypot(through.x, through.z);
  const across: IAutoMovieVector3 =
    run <= 1e-9
      ? { x: 1, y: 0, z: 0 }
      : { x: -through.z / run, y: 0, z: through.x / run };
  return AutoMovieEngineVector3.add(
    tangent,
    AutoMovieEngineVector3.scale(across, width),
  );
}

/*
 * Whether an effector is a surface of the striking limb.
 */
function carries(
  leg: boolean,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanEffector,
): boolean {
  // A held weapon's site strikes from the arm that holds it.
  if (effector.type === "held") return !leg;
  if (!("side" in effector) || effector.side !== side) return false;
  return leg
    ? effector.type === "foot" ||
        effector.type === "knee" ||
        effector.type === "shin"
    : effector.type === "hand" ||
        effector.type === "elbow" ||
        effector.type === "forearm";
}

/*
 * Parts joined into one: every list concatenated in order.
 */
function joined(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanAuthoring.IPart {
  type Part = IAutoMovieMotionHumanAuthoring.IPart;
  return AutoMovieMotionHumanAuthoring.part({
    primitives: parts.flatMap((p: Part) => p.primitives),
    modifiers: parts.flatMap((p: Part) => p.modifiers),
    events: parts.flatMap((p: Part) => p.events),
    claims: parts.flatMap((p: Part) => p.claims),
    defaults: parts.flatMap((p: Part) => p.defaults),
    leans: parts.flatMap((p: Part) => p.leans),
    attachments: parts.flatMap((p: Part) => p.attachments),
    weapons: parts.flatMap((p: Part) => p.weapons ?? []),
    variations: parts.flatMap((p: Part) => p.variations ?? []),
  });
}

/*
 * Straight into the surface, the default strike direction.
 */
const STRAIGHT: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };

/*
 * The identity rotation.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The instants a feint's phases name.
 */
type FeintInstant = "start" | "delivery" | "shown" | "end";

/*
 * Each limb's side.
 */
const SIDES: Readonly<Record<AutoMovieHumanLimb, AutoMovieHumanSide>> = {
  leftArm: "left",
  rightArm: "right",
  leftLeg: "left",
  rightLeg: "right",
};

/*
 * Whether a limb is a leg.
 */
const LEGS: Readonly<Record<AutoMovieHumanLimb, boolean>> = {
  leftArm: false,
  rightArm: false,
  leftLeg: true,
  rightLeg: true,
};

/*
 * Each limb's end joint, as a strike record names it.
 */
const ENDS: Readonly<
  Record<AutoMovieHumanLimb, IAutoMovieMotionHumanStrikingRecord.IRecord["limb"]>
> = {
  leftArm: "leftHand",
  rightArm: "rightHand",
  leftLeg: "leftFoot",
  rightLeg: "rightFoot",
};

/*
 * An arm's capsules from the shoulder outward.
 */
const ARM_SEGMENTS: readonly string[] = ["upperArm", "forearm", "fist"];

/*
 * A leg's capsules from the hip outward.
 */
const LEG_SEGMENTS: readonly string[] = ["thigh", "shin", "foot"];
