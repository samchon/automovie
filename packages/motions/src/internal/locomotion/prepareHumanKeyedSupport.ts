import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { motionHumanChannel } from "../action-channels/motionHumanChannel";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import { prepareHumanLegGoalAt } from "../leg-placement/prepareHumanLegGoalAt";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { DOWN as INWARD } from "../reference-frames/DOWN";
import { UP } from "../reference-frames/UP";
import { ZERO } from "../reference-frames/ZERO";
import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportFlight as IFlight } from "./IPrepareHumanKeyedSupportFlight";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";
import type { IPrepareHumanKeyedSupportPreferred as IPreferred } from "./IPrepareHumanKeyedSupportPreferred";
import type { IPrepareHumanKeyedSupportSwing as ISwing } from "./IPrepareHumanKeyedSupportSwing";
import { PREPARE_HUMAN_KEYED_SUPPORT_SITE_MM as SITE_MM } from "./PREPARE_HUMAN_KEYED_SUPPORT_SITE_MM";
import { prepareHumanKeyedSelfSupport } from "./prepareHumanKeyedSelfSupport";
import { prepareHumanKeyedSelfSupportTrack } from "./prepareHumanKeyedSelfSupportTrack";
import { prepareHumanKeyedSupportContact } from "./prepareHumanKeyedSupportContact";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportFlights as prepareFlights } from "./prepareHumanKeyedSupportFlights";
import { prepareHumanKeyedSupportGripCentre as gripCentre } from "./prepareHumanKeyedSupportGripCentre";
import { prepareHumanKeyedSupportOpeningGripCentre as openingGripCentre } from "./prepareHumanKeyedSupportOpeningGripCentre";
import { prepareHumanKeyedSupportPalm as preparePalm } from "./prepareHumanKeyedSupportPalm";
import { prepareHumanKeyedSupportPivot } from "./prepareHumanKeyedSupportPivot";
import { prepareHumanKeyedSupportPlaceSeed } from "./prepareHumanKeyedSupportPlaceSeed";
import { prepareHumanKeyedSupportPostureAt as postureAt } from "./prepareHumanKeyedSupportPostureAt";
import { prepareHumanKeyedSupportSwings as prepareSwings } from "./prepareHumanKeyedSupportSwings";
import { prepareHumanKeyedSupportTracks as tracks } from "./prepareHumanKeyedSupportTracks";

/**
 * Fit the active contacts at authored keys and stance boundaries.
 *
 * Stance windows follow TOWR `d6c6787`, `nodes_variables_phase_based.h`
 * lines 38–49. The existing whole-body solve owns its support equations
 * (Bouyarmane and Kheddar 2010, §§ III–IV). Between keys the shared curve
 * owner interpolates the fitted poses.
 */
export function prepareHumanKeyedSupport<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISupport<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const end: number = props.phases.end;
  if (end <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "contacts",
      value: end,
      reason: "a supported action needs a positive duration",
      fix: "give the support at least one moving or holding phase",
    });
  let prior: number = -Infinity;
  const keys: readonly IPreferred[] = (props.keys ?? []).map(
    (key: IAutoMovieMotionHumanBase.ISupportKey<Instant>, i: number): IPreferred => {
      const time: number = props.phases.time(key.time);
      if (time < 0 || time > end || time <= prior)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: `keys[${i}].time`, value: time,
          reason: "the posture keys must increase inside the action",
          fix: "give each posture a later instant inside the action",
        });
      prior = time;
      return { ...key, time, name: key.time };
    },
  );
  const contacts: readonly IHumanKeyedSupportContact[] = props.contacts.map(
    (contact: IAutoMovieMotionHumanBase.ISupportContact<Instant>, index: number): IHumanKeyedSupportContact =>
      prepareHumanKeyedSupportContact(context, props.phases, contact, index),
  );
  const selfContacts = (props.selfContacts ?? []).map(
    (contact, index): IHumanKeyedSelfSupport =>
      prepareHumanKeyedSelfSupport(context, props.phases, contact, index),
  );
  for (const contact of selfContacts) {
    const axis = `selfContacts[${contact.index}]`;
    if (contacts.some((external: IHumanKeyedSupportContact): boolean =>
      external.start <= contact.end && contact.start <= external.end &&
      motionHumanChannel(external.frame.bone) === contact.limb,
    ))
      throw parameter(axis, contact.limb, "the same limb already has an external contact in this window", "give this limb separate times for the two goals");
    const supporting = motionHumanChannel(contact.on);
    if (selfContacts.some((other: IHumanKeyedSelfSupport): boolean =>
      other !== contact && other.start <= contact.end && contact.start <= other.end &&
      (other.limb === contact.limb || other.limb === supporting ||
        (supporting === "leftHand" && other.limb === "leftArm") ||
        (supporting === "rightHand" && other.limb === "rightArm")),
    ))
      throw parameter(axis, contact.limb, "these relative goals would drive the same limb or its target frame", "use one relative goal per moving limb and keep its target independent");
  }
  const boundaries: Set<number> = new Set([0, end]);
  for (const contact of contacts) {
    boundaries.add(contact.start);
    boundaries.add(contact.end);
  }
  const phases: readonly number[] = [...boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  const flights: readonly IFlight[] = prepareFlights(
    props.phases,
    props.flights ?? [],
    contacts,
  );
  /** The flight a second lies strictly inside, if any. */
  function flying(time: number): IFlight | undefined {
    return flights.find((flight: IFlight): boolean => flight.start < time && time < flight.end);
  }
  for (let i: number = 1; i < phases.length; ++i) {
    const start: number = phases[i - 1]!;
    // No contact bears through a declared flight.
    if (flights.some((flight: IFlight): boolean => flight.start <= start && start < flight.end))
      continue;
    if (!contacts.some((contact: IHumanKeyedSupportContact): boolean => contact.start <= start && start < contact.end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: "contacts", value: start,
        reason: `no support bears from ${start} s`,
        fix: "keep a support open throughout each transfer, or declare the interval a flight",
      });
  }
  (props.keys ?? []).forEach((key: IAutoMovieMotionHumanBase.ISupportKey<Instant>, i: number): void => {
    if (key.stop === true && flying(keys[i]!.time) !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `keys[${i}].stop`, value: true,
        reason: "a body in flight cannot come to rest",
        fix: "let the posture pass inside the flight, or move it to the take-off or the landing",
      });
  });
  // A part that leaves its support for a flight flies with the body; it
  // swings over no gap of its own.
  const swings: readonly ISwing[] = prepareSwings(
    contacts,
    keys.map((key: IPreferred): number => key.time),
  ).filter(
    (swing: ISwing): boolean => flying(swing.time) === undefined,
  );
  const held: boolean =
    keys.length === 0 &&
    selfContacts.length === 0 &&
    phases.length === 2 &&
    contacts.every((contact: IHumanKeyedSupportContact): boolean => contact.fixed);
  const times: readonly number[] = held
    ? [0]
    : [...new Set([
        ...phases,
        ...selfContacts.flatMap(({ start, end }: IHumanKeyedSelfSupport): number[] => [start, end]),
        ...keys.map((key: IPreferred): number => key.time),
        ...swings.map((swing: ISwing): number => swing.time),
      ])].sort((a: number, b: number): number => a - b);

  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.posture.joints,
  };
  for (const joint of entry.pose.joints)
    joints[joint.bone] = [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  const preferred: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {},
    joints,
  };
  const fit: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
    { body },
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const frames: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  const feet: ReturnType<typeof prepareReadHumanFoot> = prepareReadHumanFoot(
    body,
  );
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] = AutoMovieEngineMath.prepareConvexHull2D();
  const legGoals: Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanLegGoalAt>> = {
    left: prepareHumanLegGoalAt(body, "left"),
    right: prepareHumanLegGoalAt(body, "right"),
  };
  const placeSeed: ReturnType<typeof prepareHumanKeyedSupportPlaceSeed> =
    prepareHumanKeyedSupportPlaceSeed(resolve, frames);
  const standing: boolean = context.entry.base.kind === "standing";
  const gripOrigin: IAutoMovieVector3 | undefined =
    props.balance === "free" ? openingGripCentre(contacts) : undefined;
  let key: number = 0;
  let stated: IPreferred | undefined;
  const posed: readonly IKey[] = times.map((time: number): IKey => {
    while (key < keys.length && keys[key]!.time <= time) stated = keys[key++];
    const relative = selfContacts.filter(({ start, end }: IHumanKeyedSelfSupport): boolean => start <= time && time <= end);
    const aloft = flying(time) !== undefined;
    // In flight no support bears: the joints take the stated posture, and the
    // arc laid below once the take-off and the landing are fitted places the
    // root.
    if (aloft && relative.length === 0) {
      const posture: IAutoMovieMotionHumanPosture = stated === undefined
        ? preferred
        : postureAt(preferred, stated.posture, body.measure.stature);
      return { time, type: "pass", posture, root: turnHumanPosture(posture), aloft: true };
    }
    const active: readonly IHumanKeyedSupportContact[] = aloft ? [] : contacts.filter(({ start, end }: IHumanKeyedSupportContact): boolean => start <= time && time <= end);
    const settled: readonly IGoal[] = active.map((contact: IHumanKeyedSupportContact): IGoal => ({ contact, frame: contact.at(time) }));
    const lifted: readonly IGoal[] = swings.filter((swing: ISwing): boolean => swing.time === time);
    const goals: readonly IGoal[] = [...settled, ...lifted];
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...goals.map(({ contact, frame }: IGoal, i: number): IAutoMovieMotionHumanBodyFitTypes.ITarget => ({
        bone: contact.frame.bone,
        point: contact.frame.point,
        goal: ZERO,
        frame,
        ...(i < settled.length && contact.window.kind !== "pivot"
          ? { normal: { local: contact.frame.normal, world: INWARD } }
          : {}),
      })),
      ...relative.map(({ target }: IHumanKeyedSelfSupport): IAutoMovieMotionHumanBodyFitTypes.ITarget => target),
    ];
    const targetAxis = (index: number): string =>
      index < goals.length
        ? `contacts[${goals[index]!.contact.index}].target`
        : `selfContacts[${relative[index - goals.length]!.index}].on`;
    for (const { contact, frame } of settled)
      if (contact.friction !== undefined && (
        props.balance === "free" || !contact.fixed ||
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP).y < 1 - 1e-12
      ))
        throw new AutoMovieMotionHumanRefusal({
          kind: "base", axis: `contacts[${contact.index}].friction`, value: contact.friction,
          reason: "only static horizontal supports admit a friction coefficient here",
          fix: "omit the coefficient or use a stationary horizontal support",
        });
    // A key's shape is stated about the entry root; from a standing entry
    // that root is at the floor, so the key is placed on its bearing contacts
    // before the fit.
    const seed: IAutoMovieMotionHumanPosture =
      stated === undefined
        ? preferred
        : standing && !aloft
          ? placeSeed(postureAt(preferred, stated.posture, body.measure.stature), settled)
          : postureAt(preferred, stated.posture, body.measure.stature);
    const grip: IAutoMovieVector3 | undefined =
      gripOrigin === undefined ? undefined : gripCentre(goals);
    const start: IAutoMovieMotionHumanPosture =
      gripOrigin === undefined || grip === undefined
        ? seed
        : {
            ...seed,
            root: AutoMovieEngineVector3.add(
              seed.root,
              AutoMovieEngineVector3.subtract(grip, gripOrigin),
            ),
          };
    const balancePoints: ReturnType<typeof prepareBalancePoints> | undefined =
      props.balance === "free" || aloft ? undefined : prepareBalancePoints(settled);
    const result: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
      { posture: seed, start, targets },
      balancePoints,
    );
    let failed: number = -1;
    let violation: number = 1;
    for (const [i, residual] of result.residuals.entries()) {
      const error: number = Math.max(
        residual.point / SITE_MM,
        residual.turn / AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
      );
      if (error <= violation) continue;
      failed = i;
      violation = error;
    }
    if (failed !== -1) {
      const residual: IAutoMovieMotionHumanBodyFitTypes.IResidual =
        result.residuals[failed]!;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: targetAxis(failed), value: residual.point / 1000,
        reason: `the contact misses by ${residual.point.toFixed(1)} mm and turns ${residual.turn.toFixed(1)} degrees at ${time} s`,
        fix: "bring the supports within reach of the same posture and align their normals",
      });
    }
    if (balancePoints !== undefined) {
      const bones: IAutoMovieResolvedBones = frames(resolve(result.posture).pose);
      const outside: number = AutoMovieEngineMath.preparePointHullDistance(
        hull(balancePoints(bones)),
      )(centre(bones));
      if (outside > AutoMovieEngineFilmTolerance.REFINEMENT)
        throw new AutoMovieMotionHumanRefusal({
          kind: "base", axis: "balance", value: outside,
          reason: `the centre of mass lies ${outside.toFixed(3)} m outside the support polygon at ${time} s`,
          fix: "widen the supports, adjust the posture, or use free balance",
        });
    }
    if (!result.feasible)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach", axis: targetAxis(0), value: time,
        reason: `no fitted posture retains these contacts within its joint and body-clearance limits at ${time} s`,
        fix: "adjust the posture or bring its supported parts nearer",
      });
    return {
      time,
      type: boundaries.has(time) || (stated?.time === time && stated.stop)
        ? "stop"
        : "pass",
      posture: result.posture,
      root: turnHumanPosture(result.posture),
      ...(aloft ? { aloft: true } : {}),
    };
  });
  // Each flight's root rides the ballistic arc of standard gravity from where
  // the take-off's fit leaves it to where the landing's fit catches it
  // (OpenStax University Physics, section 4.3, equations 4.19 and 4.22). The
  // take-off, the apex and the landing alone place it: a Hermite span keyed
  // at a parabola's ends and rates is that parabola. The apex stands at
  // `y* = y_s + ẏ_s² / (2 g)` with the launch rate
  // `ẏ_s = (y_e − y_s) / T + g T / 2`, and each keyed rate is read back from
  // the stored heights by energy, `ẏ = ±√(2 g (y* − y))`, rising before the
  // apex and falling after it, so a level span keys no rate and each keyed
  // span of height stays monotone, as velocity keys require. Across the floor
  // gravity fixes no rate of the root, which is not the centre of mass, and
  // the fits at the ends leave its travel as small as noise in a hop in
  // place. So each placing key's horizontal rate is the Fritsch–Butland
  // harmonic mean of its neighbouring secants (Fritsch and Butland 1984,
  // equation 4): the chord's own rate at the apex, a monotone C¹ junction at
  // the take-off and the landing, and zero where the push and the flight run
  // opposite ways.
  const g: number = AutoMovieEngineGravity.STANDARD;
  const keyed: IKey[] = [...posed];
  for (const flight of flights) {
    const off: number = keyed.findIndex((at: IKey): boolean => at.time === flight.start);
    const on: number = keyed.findIndex((at: IKey): boolean => at.time === flight.end);
    const from: IAutoMovieVector3 = keyed[off]!.root.position;
    const to: IAutoMovieVector3 = keyed[on]!.root.position;
    const span: number = flight.end - flight.start;
    const rise: number = (to.y - from.y) / span;
    const launch: number = rise + (g * span) / 2;
    const crest: number = from.y + (launch * launch) / (2 * g);
    const rate = (y: number, rising: boolean): number =>
      (rising ? 1 : -1) * Math.sqrt(Math.max(0, 2 * g * (crest - y)));
    const leaving: number = rate(from.y, launch > 0);
    const landing: number = rate(to.y, rise - (g * span) / 2 > 0);
    keyed[off] = { ...keyed[off]!, flown: { position: from, velocity: { x: 0, y: leaving, z: 0 } } };
    keyed[on] = { ...keyed[on]!, flown: { position: to, velocity: { x: 0, y: landing, z: 0 } } };
    const apex: number = flight.start + leaving / g;
    if (leaving > 0 && landing < 0 && apex < flight.end) {
      const share: number = (apex - flight.start) / span;
      keyed.splice(
        keyed.findIndex((at: IKey): boolean => at.time > apex),
        0,
        {
          ...keyed[off]!,
          time: apex,
          type: "pass",
          rootOnly: true,
          flown: {
            position: {
              x: from.x + (to.x - from.x) * share,
              y: crest,
              z: from.z + (to.z - from.z) * share,
            },
            velocity: ZERO,
          },
        },
      );
    }
  }
  // A landing's absorption and a take-off's push. The root comes onto the
  // floor at the touchdown rate and leaves it at the launch rate, and the
  // keyed span between a landing and the next key on the floor, or a key on
  // the floor and a take-off, holds those rates only if it sinks enough.
  // Where it does not, the root sinks to a bottom at rest between them,
  // keyed on the root alone: a uniform deceleration from the touchdown rate
  // `v` sinks `|v| Δ / 2` over `Δ` (OpenStax University Physics, section 3.4,
  // equation 3.13), and a uniform acceleration into the launch rate the same.
  // A landing followed by a take-off meets at one bottom,
  // `y_a − |v_a| Δ1 / 2 = y_b − v_b Δ2 / 2` with `Δ1 + Δ2 = S`; a lone landing
  // absorbs over at least half its floor span and a lone push likewise. Each
  // span then keys an end rate at most twice its secant, within Fritsch and
  // Carlson's monotone bound of three (Fritsch and Carlson 1980, section 4),
  // and the planted legs, keyed at the bottom, bend to the sunk hips or
  // refuse on their ranges.
  const floor: readonly IKey[] = keyed.filter(
    (at: IKey): boolean => at.aloft !== true && flying(at.time) === undefined,
  );
  const sunk: IKey[] = [];
  // Each bottom's flight: the landing it absorbs, else the take-off it pushes.
  const beside: Map<IKey, IFlight> = new Map();
  for (let i: number = 1; i < floor.length; ++i) {
    const a: IKey = floor[i - 1]!;
    const b: IKey = floor[i]!;
    if (flights.some((flight: IFlight): boolean => flight.start === a.time && flight.end === b.time))
      continue;
    const landed: IFlight | undefined = flights.find((flight: IFlight): boolean => flight.end === a.time);
    const leaving: IFlight | undefined = flights.find((flight: IFlight): boolean => flight.start === b.time);
    const fall: number = landed === undefined ? 0 : Math.max(0, -(a.flown?.velocity.y ?? 0));
    const lift: number = leaving === undefined ? 0 : Math.max(0, b.flown?.velocity.y ?? 0);
    if (fall === 0 && lift === 0) continue;
    const from: IAutoMovieVector3 = a.flown?.position ?? a.root.position;
    const to: IAutoMovieVector3 = b.flown?.position ?? b.root.position;
    const span: number = b.time - a.time;
    let first: number;
    if (fall > 0 && lift > 0) first = (2 * (from.y - to.y) + lift * span) / (fall + lift);
    else if (fall > 0) {
      if (from.y - to.y >= (fall * span) / 2) continue;
      first = Math.max(span / 2, (2 * (from.y - to.y)) / fall);
    } else {
      if (to.y - from.y >= (lift * span) / 2) continue;
      first = span - Math.max(span / 2, (2 * (to.y - from.y)) / lift);
    }
    if (!(first > 0 && first < span)) {
      const flight: IFlight = (landed ?? leaving)!;
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
        reason: `the floor from ${a.time} s to ${b.time} s is too short to absorb the landing and push into the take-off at their rates`,
        fix: "lengthen the floor between the flights, or lower the flights",
      });
    }
    const share: number = first / span;
    const position: IAutoMovieVector3 = {
      x: from.x + (to.x - from.x) * share,
      y: fall > 0 ? from.y - (fall * first) / 2 : to.y - (lift * (span - first)) / 2,
      z: from.z + (to.z - from.z) * share,
    };
    // The hips are placed on the nearer key's posture, sunk to the bottom.
    const near: IKey = share <= 0.5 ? a : b;
    const bottom: IKey = {
      ...near,
      time: a.time + first,
      type: "pass",
      posture: {
        ...near.posture,
        root: AutoMovieEngineVector3.add(
          near.posture.root,
          AutoMovieEngineVector3.subtract(position, near.root.position),
        ),
      },
      rootOnly: true,
      flown: { position, velocity: ZERO },
    };
    sunk.push(bottom);
    beside.set(bottom, (landed ?? leaving)!);
  }
  for (const bottom of sunk)
    keyed.splice(keyed.findIndex((at: IKey): boolean => at.time > bottom.time), 0, bottom);
  // The keys that place the root, as its position channel keys them.
  const placing: readonly number[] = keyed.flatMap(
    (at: IKey, i: number): number[] => (at.aloft === true ? [] : [i]),
  );
  placing.forEach((i: number, j: number): void => {
    const flown: IKey["flown"] = keyed[i]!.flown;
    if (flown === undefined) return;
    const before: IKey = keyed[placing[j - 1]!]!;
    const after: IKey = keyed[placing[j + 1]!]!;
    const rate = (axis: "x" | "z"): number => {
      const incoming: number =
        (flown.position[axis] - (before.flown?.position ?? before.root.position)[axis]) /
        (keyed[i]!.time - before.time);
      const outgoing: number =
        ((after.flown?.position ?? after.root.position)[axis] - flown.position[axis]) /
        (after.time - keyed[i]!.time);
      return incoming * outgoing > 0
        ? (2 * incoming * outgoing) / (incoming + outgoing)
        : 0;
    };
    keyed[i] = {
      ...keyed[i]!,
      flown: { ...flown, velocity: { x: rate("x"), y: flown.velocity.y, z: rate("z") } },
    };
  });
  let keyedTracks: IAutoMovieMotionHumanPreparedTrack[];
  try {
    keyedTracks = tracks(keyed, end);
  } catch (error: unknown) {
    // Only the arc's vertical rate is held against a stance: inside a flight
    // the parabola's keyed spans are monotone, and the horizontal junctions
    // are feasible by construction. A refused rate is a push or an absorption
    // the keyed root cannot run at the flight's launch or touchdown rate.
    const field: RegExpExecArray | null =
      error instanceof AutoMovieMotionHumanRefusal
        ? /^keys\[(\d+)\]\.velocity/.exec(error.axis)
        : null;
    const second: number | undefined =
      field === null ? undefined : keyed[placing[Number(field[1])]!]?.time;
    const flight: IFlight | undefined =
      second === undefined
        ? undefined
        : flights.find((at: IFlight): boolean => at.start <= second && second <= at.end);
    if (flight === undefined) throw error;
    const landing: boolean = second === flight.end;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
      reason: landing
        ? `the root's keyed absorption from the landing at ${flight.end} s cannot start at the flight's touchdown rate`
        : `the root's keyed push into the take-off at ${flight.start} s cannot end at the flight's launch rate`,
      fix: landing
        ? "key the root lower after the landing, by at least a third of the touchdown rate over that span, or shorten the flight"
        : "key the root lower before the take-off, by at least a third of the launch rate over that span, or shorten the flight",
    });
  }
  const events: IAutoMovieMotionEvent[] = [
    ...keys.map(({ name, time }: IPreferred): IAutoMovieMotionEvent => ({ name, time })),
    ...contacts.flatMap(({ index, start, end }: IHumanKeyedSupportContact): IAutoMovieMotionEvent[] => [
      { name: `support${index + 1}.start`, time: start },
      { name: `support${index + 1}.end`, time: end },
    ]),
  ];
  function bearingKeys(contact: Pick<IHumanKeyedSupportContact, "start" | "end">): readonly IKey[] {
    return [...posed, ...sunk]
      .filter(({ time }: IKey): boolean => contact.start <= time && time <= contact.end)
      .sort((a: IKey, b: IKey): number => a.time - b.time);
  }
  // Between keys the root and the joints are interpolated, which would slide
  // a planted foot, and each key's fit places the foot only within its site
  // tolerance: each fixed foot support closes its leg on the ankle where its
  // first key set it down, so the foot stays still on its support throughout.
  const planted: IAutoMovieMotionHumanPreparedTrack[] = contacts
    .filter(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.fixed &&
        (contact.window.kind === "plant" || contact.window.kind === "pivot") &&
        (contact.window.part === "leftFoot" || contact.window.part === "rightFoot"),
    )
    .map((contact: IHumanKeyedSupportContact): IAutoMovieMotionHumanPreparedTrack => {
      const side: AutoMovieHumanSide = contact.window.part === "leftFoot" ? "left" : "right";
      const goalAt: ReturnType<typeof prepareHumanLegGoalAt> = legGoals[side];
      const within: readonly IKey[] = bearingKeys(contact);
      try {
        if (contact.window.kind === "pivot")
          return prepareHumanKeyedSupportPivot(context, contact, within, (key) => resolve(key.posture).pose, frames);
        const foot: IAutoMovieResolvedBone = frames(
          resolve(within[0]!.posture).pose,
        )[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
        return prepareHumanLimbTrack({
          body,
          limb: `${side}Leg`,
          start: contact.start,
          end: contact.end,
          command: "AutoMovieMotionHumanBase.support",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: within.map(({ time, type, posture }: IKey): IHumanLimbKey => ({
            type,
            time,
            goal: {
              ...goalAt(posture, foot.worldPosition, foot.worldRotation, true),
              rotation: foot.worldRotation,
            },
            pose: resolve(posture).pose,
          })),
        });
      } catch (error: unknown) {
        // A leg that cannot take a bottom cannot absorb the landing or push
        // into the take-off beside it within its ranges.
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        const field: RegExpExecArray | null = /^keys\[(\d+)\]/.exec(error.axis);
        const bottom: IKey | undefined = field === null ? undefined : within[Number(field[1])];
        const flight: IFlight | undefined = bottom === undefined ? undefined : beside.get(bottom);
        if (bottom === undefined || flight === undefined) throw error;
        throw new AutoMovieMotionHumanRefusal({
          kind: error.kind,
          axis: `flights[${flight.index}]`,
          value: [flight.start, flight.end],
          reason: `the ${side} leg cannot bend to the hips sunk to ${bottom.flown!.position.y.toFixed(3)} m at ${bottom.time} s, where the root absorbs the flight's landing or pushes into its take-off`,
          fix: "lengthen the floor beside the flight, or lower the flight",
        });
      }
    });
  const palms: IAutoMovieMotionHumanPreparedTrack[] = contacts
    .filter((contact: IHumanKeyedSupportContact): boolean =>
      contact.fixed && contact.window.kind === "bear" &&
      (contact.window.region === "palmLeft" || contact.window.region === "palmRight"),
    )
    .map((contact: IHumanKeyedSupportContact): IAutoMovieMotionHumanPreparedTrack =>
      preparePalm(context, contact, bearingKeys(contact), (key) => resolve(key.posture).pose, frames),
    );
  const relativeTracks = selfContacts
    .filter(({ start, end }: IHumanKeyedSelfSupport): boolean => start < end)
    .map((contact: IHumanKeyedSelfSupport): IAutoMovieMotionHumanPreparedTrack => {
      try {
        return prepareHumanKeyedSelfSupportTrack(
          context, contact, bearingKeys(contact), (key) => resolve(key.posture).pose, frames,
        );
      } catch (error: unknown) {
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        throw new AutoMovieMotionHumanRefusal({
          kind: error.kind,
          axis: `selfContacts[${contact.index}].on`,
          value: error.value,
          reason: error.reason,
          fix: error.fix,
        });
      }
    });
  return prepareHumanPart({
    tracks: [...keyedTracks, ...planted, ...palms, ...relativeTracks],
    contacts: [
      ...contacts.map(({ window }: IHumanKeyedSupportContact) => window),
      ...selfContacts.flatMap(({ window }: IHumanKeyedSelfSupport) => window === undefined ? [] : [window]),
    ],
    events,
    ...(props.ends === undefined ? {} : { ends: { kind: props.ends } }),
  });

  /** Bind the material points and the foot outlines that bear at this key. */
  function prepareBalancePoints(
    settled: readonly IGoal[],
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
    const sides: AutoMovieHumanSide[] = [];
    const points: IAutoMovieVector3[] = [];
    for (const { contact, frame } of settled) {
      if (contact.window.kind === "grip") continue;
      if (contact.wholeFoot)
        sides.push(contact.window.part === "leftFoot" ? "left" : "right");
      else points.push(frame.position);
    }
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
      ...points,
      ...feet(bones).base(sides),
    ];
  }
}
