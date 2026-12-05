import type {
  IAutoMovieContactReceipt,
  IAutoMovieMark,
  IAutoMovieMarkContacts,
  IAutoMovieMarkSupportWrenches,
  IAutoMovieMeasureContact,
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSupportWrench,
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieResolveContactEvents,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import type { ContactImpactScanReader } from "../internal/continuous-contact/ContactImpactScanReader";
import type { IContactImpactHit } from "../internal/continuous-contact/IContactImpactHit";
import type { IContactImpactScan } from "../internal/continuous-contact/IContactImpactScan";
import type { IContactImpactScanState } from "../internal/continuous-contact/IContactImpactScanState";
import type { IContactImpactScanStep } from "../internal/continuous-contact/IContactImpactScanStep";
import type { IContactWeaponReader } from "../internal/continuous-contact/IContactWeaponReader";
import { prepareContactImpactScan } from "../internal/continuous-contact/prepareContactImpactScan";
import { prepareContinuousContact } from "../internal/continuous-contact/prepareContinuousContact";
import { prepareSampleContactWeapon } from "../internal/continuous-contact/prepareSampleContactWeapon";
import { stopContactImpactBodies } from "../internal/continuous-contact/stopContactImpactBodies";

/** Public operations for Auto Movie Engine Composition Contact. */
export namespace AutoMovieEngineCompositionContact {
  /** One oriented pair of collider slots and its half-open active windows. */
  export interface IContinuousPair {
    readonly a: number;
    readonly b: number;
    /** Nonempty, ascending, disjoint windows of positive width in seconds. */
    readonly windows: readonly IAutoMovieMotionInterval[];
  }

  /** Collider and pair slots fixed before binding the displayed paths. */
  export interface IContinuousProps {
    readonly shapes: readonly IAutoMoviePhysicalShape[];
    readonly pairs: readonly IContinuousPair[];
  }

  /** Fixed pair geometry ready for the current world paths. */
  export interface IContinuousBinding {
    /** Binds one path per shape slot, in seconds on the windows' clock. */
    preparePaths(
      paths: readonly IAutoMovieResolveContactEvents.IContinuousPath[],
    ):
      | IAutoMovieMotionPreparationSuccess<IAutoMovieResolveContactEvents.IContinuousRead>
      | IAutoMovieEngineRefusal<"count" | "path">;
  }

  /**
   * Binds unique sphere or capsule pairs for earliest continuous contact.
   *
   * The declared orientation sets the witness direction. Hits identify the
   * input pair slots and include every proved tie in that order. An unresolved
   * pair that can precede or tie the earliest hit prevents a hit result.
   *
   * Each ordinary search intersects the active windows. A terminal query
   * selects closing states with `start < time && time <= end`.
   * Unsupported geometry and missing coverage become issues in relevant windows.
   */
  export function prepareContinuous(
    props: IContinuousProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IContinuousBinding>
    | IAutoMovieEngineRefusal<"pair" | "times"> {
    return prepareContinuousContact(props);
  }

  /**
   * Prepare to measure whether two displayed bodies meet: the least signed separation, in
   * metres, between every declared collider of one body's named segments (an
   * effector, such as a striking surface) and every declared collider of the
   * other's (a region), at their displayed world poses, by the native geometric
   * contact query. Negative is compression. A pair beyond the prediction
   * distance reads as no contact. The measurement is of the displayed bodies,
   * never of two landmarks, so a refused contact means the bodies did not
   * meet.
   *
   * @returns The reader of both sides' displayed poses and the time: the least
   *   separation and its colliders, and the contact record `auditOutcome` reads
   *   when the separation is within `tolerance` (an impulse of zero: a geometric
   *   touch, not a solved one).
   */
  export function prepareMeasure(
    input: IMeasureFixed,
  ): (
    a: IAutoMovieMeasureContact.ISide["segments"],
    b: IAutoMovieMeasureContact.ISide["segments"],
    t: number,
  ) => IAutoMovieMeasureContact.IResult {
    const sources: IPosedColliders = preparePosedColliders(input.a);
    const targets: IPosedColliders = preparePosedColliders(input.b);
    const prediction: number = input.prediction ?? 1;
    const tolerance: number = input.tolerance ?? 0;
    return (
      a: IAutoMovieMeasureContact.ISide["segments"],
      b: IAutoMovieMeasureContact.ISide["segments"],
      t: number,
    ): IAutoMovieMeasureContact.IResult => {
      const from: IAutoMoviePreparePhysicalGeometry.ICollider[] = sources(a);
      const to: IAutoMoviePreparePhysicalGeometry.ICollider[] = targets(b);
      if (from.length === 0 || to.length === 0)
        throw new Error(
          `No declared colliders between ${input.a.subject} and ${input.b.subject}`,
        );
      let best: IAutoMovieMeasureContact.IResult = {
        separation: Infinity,
        a: null,
        b: null,
        contact: null,
      };
      for (const source of from)
        for (const target of to) {
          const separation: number =
            input.queries.contact(source, target, t, prediction)?.separation ??
            Infinity;
          if (separation < best.separation)
            best = {
              separation,
              a: source.bone,
              b: target.bone,
              contact: null,
            };
        }
      return best.separation <= tolerance
        ? {
            ...best,
            contact: {
              a: { subject: input.a.subject, region: input.a.region },
              b: { subject: input.b.subject, region: input.b.region },
              time: t,
              impulse: 0,
            },
          }
        : best;
    };
  }

  /** What a measure is fixed to: all but the displayed poses and the time. */
  export interface IMeasureFixed extends Omit<
    IAutoMovieMeasureContact.IInput,
    "a" | "b" | "time"
  > {
    /** One body, without its displayed poses. */
    a: Omit<IAutoMovieMeasureContact.ISide, "segments">;

    /** The other body, without its displayed poses. */
    b: Omit<IAutoMovieMeasureContact.ISide, "segments">;
  }

  /**
   * Prepare the contacts of several moving weapons with several bodies that may each
   * carry one of those weapons, resolved together and in time order: who meets
   * what, and when.
   *
   * Every weapon is a sphere whose centre moves on its free path (the path it
   * takes until it meets something), or a capsule, a segment swept by that
   * radius, when it also gives the axis's other end: a shin, a forearm, any
   * limb segment that strikes along its length, so another body crossing the
   * segment between its ends is met, not passed between sparse points; a
   * tapered capsule's radius runs linearly from one end to the other, as a limb
   * narrows from one joint to the next. Every body is a signed distance at a
   * second, from a point and, for capsule weapons, from a segment (the least
   * signed distance over the segment's points). Both may depend on which
   * weapons have already stopped, because a stopped weapon changes the pose of
   * the body that carries it. The method is the event loop of impulse-based
   * simulation (Mirtich 1996, Impulse-based Dynamic Simulation of Rigid Body
   * Systems, ch. 3) with continuous collision detection for each candidate
   * (Redon, Kheddar and Coquillart 2002): find every moving weapon's first time
   * of impact against the bodies it does not belong to, stop only the earliest,
   * and re-evaluate every other weapon against the poses that stop produces,
   * until no weapon meets anything. Each first impact is found by a fixed-step
   * scan of the signed gap and a bracketed root search of the first crossing to
   * a nanosecond (`firstContactImpact`), so the result is deterministic; a
   * contact shorter than one step (a weapon and a body passing through each
   * other within it) is the scan's stated blind spot, so the step must stay
   * below the time either needs to cross the other's thickness. A weapon that
   * states the span it is live in (`from`, `to`) is scanned only on the scan's
   * own steps that reach into that span, since outside it the weapon meets
   * nothing; the steps are the same as a scan of the whole span, so the result
   * is too, and a performance of many strikes scans each strike over its own
   * window instead of over the whole performance. Since only the earliest
   * impact is stopped, each round reads the moving weapons' scans together, one
   * grid step at a time and in the order the weapons become live: the step at
   * which a first scan finds a contact ends the round, so no weapon is read
   * past the earliest impact, and one that becomes live after it cannot be
   * earlier. Ties in time are broken by the weapons' ids, and a weapon that
   * touches the moment another stops is stopped at that same second, so the
   * result does not depend on the order the weapons are listed in.
   *
   * A weapon may produce both endpoints together through `sample`; this
   * replaces its separate endpoint calls for that exact query. The declared
   * presence of `tail` still fixes its sphere or capsule kind. Samples are
   * recomputed at every query and after each committed stop, including when two
   * events share the same second.
   *
   * Initial penetration or touch is a contact. A body may explicitly certify
   * that this initial episode was resolved and is departing: either no new
   * entry occurs in this search, or a positive-gap witness precedes any new
   * entry. Only that pair is deferred until its witness; the scan clock, other
   * bodies and later entry remain unchanged. Unknown departure retains initial
   * reporting. The body's physical model owns this information because signed
   * distance alone cannot establish it.
   *
   * A contact is mutual. A weapon and the body that carries it are two measures
   * of one limb (a capsule and that body's signed distance), and they need not
   * agree to the millimetre, so of two limbs swung into each other one weapon
   * touches the other body before the other weapon touches back. When the part
   * a weapon meets carries a weapon of its own that is still moving (the body
   * says so through `carried`), that weapon stops at the same second against
   * the striker's body: neither limb is driven on into the one that has already
   * stopped on it.
   *
   * Weapons may be the capsules of one rigid part (`group`): an arm's upper
   * arm, forearm and fist. The part stops where any of its capsules first meets
   * a body, so once one stops, the others are scanned no more and give no
   * event: what they touch afterwards is the stopped part resting on the body
   * it met, not a second strike.
   *
   * This resolves simultaneous strikes consistently: two fists crossing each
   * other's arms, two shins meeting, a block that arrives first. It is a
   * kinematic resolution of contact times, not a force simulation.
   *
   * @param input The weapons, the bodies and the grid's step.
   * @returns The reader of the span's start and end: the stops, in time order.
   * @throws {Error} When the span or the step is not positive, the scan grid's
   *   step count over the span exceeds the safe-integer range (a RangeError
   *   from the scan), a weapon id repeats, a weapon's live span ends before it
   *   begins, a tail radius is given without a tail or is negative, a sample
   *   changes its declared sphere/capsule kind, a capsule weapon meets a body
   *   that measures no segment, a departure witness is invalid, or a body names
   *   a carried weapon that is not its own.
   */
  export function prepareResolveEvents(
    input: Omit<IAutoMovieResolveContactEvents.IInput, "start" | "end">,
  ): (
    start: number,
    end: number,
  ) => IAutoMovieResolveContactEvents.IEvent[] {
    if (input.step <= 0) throw new Error("A contact scan step is positive");
    const ids: Set<string> = new Set();
    for (const w of input.weapons) {
      if (ids.has(w.id)) throw new Error(`Repeated contact weapon ${w.id}`);
      ids.add(w.id);
      if (w.start !== undefined && w.end !== undefined && w.end < w.start)
        throw new Error(
          `Contact weapon ${w.id} has a live span that ends before it begins`,
        );
      if (
        w.tailRadius !== undefined &&
        (w.tail === undefined || w.tailRadius < 0)
      )
        throw new Error(
          `Contact weapon ${w.id} has a tail radius without a tail, or a negative one`,
        );
    }
    // In the order the weapons become live, so the earliest impact is found
    // early and bounds the scans after it; ties in time go to the lesser id.
    // Each group's place, in the order its first weapon is placed.
    const groups: Map<string, number> = new Map();
    const weapons: readonly IStriking[] = [...input.weapons]
      .sort(
        (
          a: IAutoMovieResolveContactEvents.IWeapon,
          b: IAutoMovieResolveContactEvents.IWeapon,
        ): number =>
          (a.start ?? -Infinity) - (b.start ?? -Infinity) ||
          AutoMovieEngineText.compareCodeUnits(a.id, b.id),
      )
      .map(
        (
          weapon: IAutoMovieResolveContactEvents.IWeapon,
          place: number,
        ): IStriking => {
          const name: string | undefined = weapon.group;
          let group: number = -1;
          if (name !== undefined) {
            group = groups.get(name) ?? groups.size;
            groups.set(name, group);
          }
          return {
            weapon,
            place,
            group,
            start: weapon.start ?? -Infinity,
            sample:
              weapon.sample === undefined
                ? undefined
                : prepareSampleContactWeapon(weapon),
            scan: prepareContactImpactScan(weapon, input),
          };
        },
      );

    // The weapons each body carries, by the body's place: the body names the
    // one it carries at a stop, among its own.
    const carrying: readonly (readonly IStriking[])[] = input.bodies.map(
      (body: IAutoMovieResolveContactEvents.IBody): readonly IStriking[] =>
        weapons.filter(
          ({ weapon }: IStriking): boolean => weapon.owner === body.id,
        ),
    );
    return (
      start: number,
      end: number,
    ): IAutoMovieResolveContactEvents.IEvent[] => {
      if (end <= start) throw new Error("A contact span ends after it begins");
      const events: IAutoMovieResolveContactEvents.IEvent[] = [];

    // The weapons that have met something, and the groups whose part has
    // stopped, by place: their remaining weapons meet nothing more, and they
    // are not added to the stops, which name only weapons that met.
      const met: boolean[] = [];
      const halted: boolean[] = [];
      function resting({ place, group }: IStriking): boolean {
        return met[place] === true || halted[group] === true;
      }
      function stop(
      { weapon, place, group }: IStriking,
      against: string,
      time: number,
    ): void {
        events.push({ weapon: weapon.id, against, time: time });
        met[place] = true;
        if (group >= 0) halted[group] = true;
      }
      for (;;) {
        let best: IFound | undefined;
        const after: number = events.at(-1)?.time ?? start;

      // The bodies as the stops so far leave them, prepared once here: this
      // search's scans read them, and so does `carried` after it.
        const bodies: readonly IAutoMovieResolveContactEvents.IBody[] =
        stopContactImpactBodies(input.bodies, events);

      // The moving weapons' scans of this search, read together a grid step at
      // a time: every scan reads the same seconds, a contact found at a step
      // lies in the bracket that step closes, and a scan still clear there can
      // only meet something later. So the step at which the first scan finds a
      // contact ends the search for all, and no weapon is read past the
      // earliest contact. A weapon that becomes live after the earliest contact
      // found so far cannot be earlier, and is not read.
        const scans: IContactImpactScan[] = [];
        const scanned: IStriking[] = [];
        const states: IContactImpactScanState[] = [];
        for (const striking of weapons) {
          if (resting(striking)) continue;
          if (striking.start > (best?.time ?? end)) break;
          const scan: IContactImpactScan = striking.scan(
            bodies,
            events,
            Math.max(start, after),
            best?.time ?? end,
          );
          const opened: IContactImpactScanStep = scan.start();
          scans.push(scan);
          scanned.push(striking);
          states.push(opened.state);
          best = earlier(best, striking, opened.hit);
        }
        while (best === undefined) {
          let step: number = Infinity;
          for (const state of states) step = Math.min(step, state.next);
          if (step === Infinity) break;
          for (let i: number = 0; i < scans.length; ++i) {
            const striking: IStriking = scanned[i]!;
            if (best !== undefined && striking.start > best.time) break;
            if (states[i]!.next !== step) continue;
            const read: IContactImpactScanStep = scans[i]!.advance(
              states[i]!,
              best?.time,
            );
            states[i] = read.state;
            best = earlier(best, striking, read.hit);
          }
        }
        if (best === undefined) return events;

      // The contact is mutual: when the part met carries a weapon of its own
      // that is still moving, that weapon has met the striker in the same
      // touch and stops at the same second.
        const { weapon: striker, sample }: IStriking = best.striking;
        const body: IAutoMovieResolveContactEvents.IBody =
        bodies[best.against]!;
        const frame: IAutoMovieResolveContactEvents.IWeaponFrame | undefined =
        sample?.(best.time, events);
        const p: IAutoMovieVector3 =
        frame === undefined
          ? striker.position(best.time, events)
          : frame.position;
        const own: string | undefined = body.carried?.(
          p,
          frame === undefined
            ? (striker.tail?.(best.time, events) ?? p)
            : (frame.tail ?? p),
          best.time,
          events,
          striker.owner,
        );
        stop(best.striking, body.id, best.time);
        if (own === undefined) continue;
        const carried: IStriking | undefined = carrying[best.against]!.find(
          ({ weapon }: IStriking): boolean => weapon.id === own,
        );
        if (carried === undefined)
        throw new Error(`Body ${body.id} carries no contact weapon ${own}`);
        if (!resting(carried)) stop(carried, striker.owner, best.time);
      }
    };
  }

  /**
   * Prepare the solved contacts acting at one time as inspection marks: for
   * each contact, one arrow per collider at the contact point, along the force
   * that collider receives, as long as the mean force times a stated scale.
   *
   * A receipt acts at `t` when the solver measured it: its latest
   * completed step at or before `t`, within that step's duration, has a
   * positive finite impulse and no positive separation. Both arrows start at
   * that step's point and are `metresPerNewton` times the step's mean force,
   * its impulse over its duration, long. The first collider's arrow points
   * against the step's normal and the second collider's along it, because the
   * normal runs from the first toward the second and each is pushed away from
   * the other. Geometric receipts, which assert no impulse, draw nothing.
   *
   * Each mark has kind `contact`, label `contact force`, colour teal `00c2a8`
   * and the path `<body>/<bone>/contact/<receipt id>` of the collider it acts
   * on, first collider first, in world metres and unanchored, so selecting a
   * body selects the force it received whatever order the receipt names the
   * pair in. A collider's mark is flagged when `ownership` shows its segment
   * dynamic at the step, its segment's latest event at or before the step being
   * `dynamic`, and the step states that it received none of the solved impulse,
   * as when an exaggerated mode's response rounds the impulse to zero: the
   * solver measured a force that body never felt. The compliant solver gives a
   * static or kinematic side no impulse by design and states zero for it, so
   * such a side, including a segment without history such as the floor, is
   * never flagged; a step without the statement is a direct native measurement
   * and is not flagged; without `ownership` no mark is flagged, because a
   * stated zero alone cannot tell a rounded dynamic body from a static one.
   *
   * A rigid impact arrests a body within one step, so its mean force can be
   * tens of times its resting weight and no single scale draws both inside a
   * frame. With `maximumLength`, an arrow that would be longer keeps its
   * direction and is drawn at that length under kind `contact/clamped`, colour
   * dark teal `007a6a` and label `contact force clamped at <length> m (at least
   * <length / metresPerNewton> N)`, so a clamped arrow is never read at its
   * drawn length; `marks=contact` still selects it, because the kind lies
   * beneath `contact`. Clamping is not an anomaly and leaves the flag to the
   * transfer rule.
   *
   * It throws for a scale or a maximum length that is not positive and for an
   * acting step without a positive duration.
   *
   * @param props.receipts Contact episodes, as the composition's contact
   *   measurement and the solver record them.
   * @param props.metresPerNewton Arrow length per newton of mean force.
   * @param props.maximumLength Optional longest drawn arrow in metres.
   * @param props.ownership Optional ownership history of the same performance,
   *   which decides which sides are dynamic.
   * @returns The reader of the drawn film time, seconds: two marks per acting
   *   contact, in the receipts' order.
   */
  export function prepareMarkContacts(
    props: Omit<IAutoMovieMarkContacts.IProps, "time">,
  ): (t: number) => IAutoMovieMark[] {
    if (props.metresPerNewton <= 0)
      throw new Error(
        `markAutoMovieContacts: metres per newton ${props.metresPerNewton} is not positive`,
      );
    const maximum: number | undefined = props.maximumLength;
    if (maximum !== undefined && maximum <= 0)
      throw new Error(
        `markAutoMovieContacts: maximum length ${maximum} is not positive`,
      );
    const clamped: string =
      maximum === undefined
        ? ""
        : `contact force clamped at ${maximum} m (at least ${Number((maximum / props.metresPerNewton).toPrecision(3))} N)`;

    const episodes: readonly IContactEpisode[] = props.receipts.flatMap(
      (receipt: IAutoMovieContactReceipt): IContactEpisode[] =>
        receipt.source !== "solver"
          ? []
          : [
              {
                receipt,
                steps: receipt.samples ?? [],
                sides: (["a", "b"] as const).map(
                  (side: "a" | "b"): IContactSide => ({
                    side,
                    path: `${receipt[side].body}/${receipt[side].bone}/contact/${receipt.id}`,
                    dynamic: prepareDynamic(
                      props.ownership,
                      receipt[side].body,
                      receipt[side].bone,
                    ),
                  }),
                ),
              },
            ],
    );
    return (t: number): IAutoMovieMark[] => {
      const marks: IAutoMovieMark[] = [];
      for (const { receipt, steps, sides } of episodes) {
        let step: (typeof steps)[number] | undefined;
        for (let i: number = steps.length - 1; i >= 0; i--)
        if (steps[i]!.start <= t + 1e-9) {
          step = steps[i];
          break;
        }
        if (step === undefined || step.impulse <= 0 || step.separation > 0)
        continue;
        if (step.end <= step.start)
        throw new Error(
          `markAutoMovieContacts: contact ${receipt.id} has a step without a positive duration`,
        );
        if (t >= step.end) continue;
        const scaled: number =
        (step.impulse / (step.end - step.start)) * props.metresPerNewton;

      // Past the stated maximum the arrow keeps its direction and declares its clamp in its kind.
        const clamp: boolean = maximum !== undefined && scaled > maximum;
        const length: number = clamp ? maximum! : scaled;

      // The normal runs from a toward b, so a is pushed against it and b along it.
        for (const { side, path, dynamic } of sides) {
          const sign: number = side === "a" ? -length : length;
          marks.push({
          path,
          kind: clamp ? "contact/clamped" : "contact",
          label: clamp ? clamped : "contact force",
          color: clamp ? 0x007a6a : 0x00c2a8,
          shape: {
            type: "arrows",
            origins: [step.point.x, step.point.y, step.point.z],
            vectors: [
              step.normal.x * sign,
              step.normal.y * sign,
              step.normal.z * sign,
            ],
          },
          // A stated zero is an anomaly only for a side that was dynamic and so was owed the impulse.
          flagged:
            step.appliedImpulse?.[side] === 0 && dynamic(step.start),
          anchor: null,
        });
        }
      }
      return marks;
    };
  }

  /**
   * Prepare the support wrenches governing one time as inspection marks: the
   * force the controller allocated to actual floor witnesses, and any shortfall
   * from what it requested.
   *
   * A body's wrench governs `t` when it is that body's latest record at
   * or before `t` and `t` lies before its time plus `interval`,
   * the cache step the controller allocated it for. Its allocated force is an
   * arrow from the recorded centre of mass, `metresPerNewton` times the force;
   * a zero allocation draws no such arrow. When the residual force exceeds the
   * optimisation error the allocator itself admits, 1e-6 of its scale, taken
   * here as the larger of 1 N and the requested force because the record keeps
   * no lever to restore the moment term, a second arrow starts at the allocated
   * arrow's tip, so the two arrows add up to the requested force. A body with
   * no witnesses therefore draws only its whole request as shortfall. Moments
   * are not drawn. Both quantities are motor demand before native caps and
   * integration, not measured load; `markContacts` draws the force contacts
   * actually transferred.
   *
   * The allocated mark has kind `support/allocated`, label `allocated support
   * force`, colour slate blue `7b68ee` and path `<body>/support/allocated`. The
   * shortfall mark has kind `support/shortfall`, label `support force
   * shortfall`, colour dark orange `ff8c00`, path `<body>/support/shortfall`
   * and is flagged, because a request the floor witnesses could not carry is an
   * anomaly. Both are in world metres and unanchored, in the order each body's
   * first record appears.
   *
   * It throws for an interval or a scale that is not positive.
   *
   * @param props.wrenches Support wrench records of a physics cache or
   *   playback.
   * @param props.interval The cache step each record governs.
   * @param props.metresPerNewton Arrow length per newton.
   * @returns The reader of the drawn film time, seconds: up to two marks per
   *   governed body.
   */
  export function prepareMarkSupportWrenches(
    props: Omit<IAutoMovieMarkSupportWrenches.IProps, "time">,
  ): (t: number) => IAutoMovieMark[] {
    if (props.interval <= 0)
      throw new Error(
        `markAutoMovieSupportWrenches: interval ${props.interval} is not positive`,
      );
    if (props.metresPerNewton <= 0)
      throw new Error(
        `markAutoMovieSupportWrenches: metres per newton ${props.metresPerNewton} is not positive`,
      );

    // Records are ordered by time, so the last one at or before the time is each
    // body's latest, and the bodies stand in the order of their first records.
    const bodies: readonly IWrenchBody[] = props.wrenches
      .map((wrench: IAutoMoviePhysicalSupportWrench): string => wrench.body)
      .filter(
        (body: string, at: number, list: string[]): boolean =>
          list.indexOf(body) === at,
      )
      .map(
        (body: string): IWrenchBody => ({
          wrenches: props.wrenches.filter(
            (wrench: IAutoMoviePhysicalSupportWrench): boolean =>
              wrench.body === body,
          ),
          allocated: prepareArrow(body, "allocated", props.metresPerNewton),
          shortfall: prepareArrow(body, "shortfall", props.metresPerNewton),
        }),
      );
    return (t: number): IAutoMovieMark[] => {
      const marks: IAutoMovieMark[] = [];
      for (const body of bodies) {
        let wrench: IAutoMoviePhysicalSupportWrench | undefined;
        for (const candidate of body.wrenches)
        if (candidate.time <= t + 1e-9) wrench = candidate;
        if (wrench === undefined || t - wrench.time >= props.interval) continue;
        const allocated: IAutoMovieVector3 = wrench.allocated.force;
        const tip: IAutoMovieVector3 = {
          x: wrench.origin.x + allocated.x * props.metresPerNewton,
          y: wrench.origin.y + allocated.y * props.metresPerNewton,
          z: wrench.origin.z + allocated.z * props.metresPerNewton,
        };
        if (norm(allocated) > 0)
        marks.push(body.allocated(wrench.origin, allocated));

      // Shortfall beyond the allocator's admitted optimisation error.
        const admitted: number = 1e-6 * Math.max(1, norm(wrench.requested.force));
        if (norm(wrench.residual.force) > admitted)
        marks.push(body.shortfall(tip, wrench.residual.force));
      }
      return marks;
    };
  }

  /*
   * A side's colliders at its displayed poses.
   */
  type IPosedColliders = (
    segments: IAutoMovieMeasureContact.ISide["segments"],
  ) => IAutoMoviePreparePhysicalGeometry.ICollider[];

  /*
   * Prepare the colliders of a side's named segments.
   */
  function preparePosedColliders(side: IMeasureFixed["a"]): IPosedColliders {
    const named: readonly IAutoMoviePhysicalSegment[] =
      side.profile.segments.filter(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          side.bones.includes(segment.bone),
      );
    return (
      segments: IAutoMovieMeasureContact.ISide["segments"],
    ): IAutoMoviePreparePhysicalGeometry.ICollider[] =>
      named.flatMap(
        (
          segment: IAutoMoviePhysicalSegment,
        ): IAutoMoviePreparePhysicalGeometry.ICollider[] => {
          const pose: IAutoMovieRigidTransform | undefined =
            segments[segment.bone];
          if (!pose)
            throw new Error(
              `Missing displayed pose ${side.subject}.${segment.bone}`,
            );
          return segment.shapes.map(
            (
              shape: IAutoMoviePhysicalShape,
            ): IAutoMoviePreparePhysicalGeometry.ICollider => ({
              body: side.subject,
              bone: segment.bone,
              shape,
              pose,
            }),
          );
        },
      );
  }

  /*
   * One weapon in the order the weapons become live, with its place there, its
   * group's place (-1 without a group), when it becomes live, its combined
   * geometry where it has one, and its scans.
   */
  interface IStriking {
    weapon: IAutoMovieResolveContactEvents.IWeapon;
    place: number;
    group: number;
    start: number;
    sample: IContactWeaponReader | undefined;
    scan: ContactImpactScanReader;
  }

  /*
   * The contact found so far: its weapon, the place of the body met and when.
   */
  interface IFound extends IContactImpactHit {
    striking: IStriking;
  }

  /*
   * The earlier of the contact found so far and a weapon's own, when it has one:
   * the lesser time, then the lesser weapon id.
   */
  function earlier(
    best: IFound | undefined,
    striking: IStriking,
    hit: IContactImpactHit | undefined,
  ): IFound | undefined {
    return hit !== undefined &&
      (best === undefined ||
        hit.time < best.time ||
        (hit.time === best.time &&
          striking.weapon.id < best.striking.weapon.id))
      ? { striking, ...hit }
      : best;
  }

  /*
   * One solved contact's steps and its two sides.
   */
  interface IContactEpisode {
    receipt: IAutoMovieContactReceipt;
    steps: NonNullable<IAutoMovieContactReceipt["samples"]>;
    sides: readonly IContactSide[];
  }

  /*
   * One side of a contact: its mark's path and whether it is dynamic at a time.
   */
  interface IContactSide {
    side: "a" | "b";
    path: string;
    dynamic: (t: number) => boolean;
  }

  /*
   * Prepare whether a segment's latest ownership event at or before a time is
   * dynamic; no history means static.
   */
  function prepareDynamic(
    ownership: IAutoMovieMarkContacts.IProps["ownership"],
    body: string,
    bone: string,
  ): (t: number) => boolean {
    const history: readonly IAutoMoviePhysicalOwnershipEvent[] = (
      ownership ?? []
    ).filter(
      (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
        event.body === body && event.bone === bone,
    );
    return (t: number): boolean => {
      let kind: IAutoMoviePhysicalOwnershipEvent["kind"] | undefined;
      for (const event of history) if (event.time <= t + 1e-9) kind = event.kind;
      return kind === "dynamic";
    };
  }

  /*
   * One body's support wrenches in time and its two arrows.
   */
  interface IWrenchBody {
    wrenches: readonly IAutoMoviePhysicalSupportWrench[];
    allocated: IArrow;
    shortfall: IArrow;
  }

  /*
   * One unanchored world arrow of a support force from its origin.
   */
  type IArrow = (
    origin: IAutoMovieVector3,
    force: IAutoMovieVector3,
  ) => IAutoMovieMark;

  /*
   * Prepare a body's unanchored world arrows of a support force, scaled to
   * metres.
   */
  function prepareArrow(
    body: string,
    part: "allocated" | "shortfall",
    metresPerNewton: number,
  ): IArrow {
    const path: string = `${body}/support/${part}`;
    const kind: string = `support/${part}`;
    const allocated: boolean = part === "allocated";
    return (
      origin: IAutoMovieVector3,
      force: IAutoMovieVector3,
    ): IAutoMovieMark => ({
      path,
      kind,
      label: allocated ? "allocated support force" : "support force shortfall",
      color: allocated ? 0x7b68ee : 0xff8c00,
      shape: {
        type: "arrows",
        origins: [origin.x, origin.y, origin.z],
        vectors: [
          force.x * metresPerNewton,
          force.y * metresPerNewton,
          force.z * metresPerNewton,
        ],
      },
      flagged: !allocated,
      anchor: null,
    });
  }

  /*
   * Euclidean length of a world vector.
   */
  function norm(vector: IAutoMovieVector3): number {
    return Math.hypot(vector.x, vector.y, vector.z);
  }
}
