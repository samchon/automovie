import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
  AutoMovieCoreVelocityDt,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { prepareLowerHumanPosture } from "../body-kinematics/prepareLowerHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
import { preparePose as prepareTangles } from "../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { evaluatorPrepareRead } from "../evaluator/evaluatorPrepareRead";
import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { prepareHumanFootSwing } from "../foot-support/prepareHumanFootSwing";
import { prepareReadHumanFoot } from "../foot-support/prepareReadHumanFoot";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanLegGoalAt } from "../leg-placement/prepareHumanLegGoalAt";
import { HUMAN_LIMB_ORDER_OWNERS } from "../limb-chain-placement/HUMAN_LIMB_ORDER_OWNERS";
import { humanLimbOrderOwner } from "../limb-chain-placement/humanLimbOrderOwner";
import type { ISupportKeyPosture } from "../motion-compiler/support/ISupportKeyPosture";
import { declareEnteredSupports } from "../motion-compiler/support/declareEnteredSupports";
import { faceSupportContact } from "../motion-compiler/support/faceSupportContact";
import { narrowSupportPosture } from "../motion-compiler/support/narrowSupportPosture";
import { placeSupportContact } from "../motion-compiler/support/placeSupportContact";
import { prepareSupportPostures } from "../motion-compiler/support/prepareSupportPostures";
import { refineSupportKeys } from "../motion-compiler/support/refineSupportKeys";
import { settleSupportCentre } from "../motion-compiler/support/settleSupportCentre";
import { splitSupportWindow } from "../motion-compiler/support/splitSupportWindow";
import { spreadSupportLoad } from "../motion-compiler/support/spreadSupportLoad";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { DOWN as INWARD } from "../reference-frames/DOWN";
import { UP } from "../reference-frames/UP";
import { ZERO } from "../reference-frames/ZERO";
import { humanFrameHeading } from "../reference-frames/humanFrameHeading";
import type { IHumanFixedSupportKey } from "./IHumanFixedSupportKey";
import type { IHumanKeyedSelfSupport } from "./IHumanKeyedSelfSupport";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportFlight as IFlight } from "./IPrepareHumanKeyedSupportFlight";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";
import type { IPrepareHumanKeyedSupportKey as IKey } from "./IPrepareHumanKeyedSupportKey";
import type { IPrepareHumanKeyedSupportPreferred as IPreferred } from "./IPrepareHumanKeyedSupportPreferred";
import type { IPrepareHumanKeyedSupportSwing as ISwing } from "./IPrepareHumanKeyedSupportSwing";
import { PREPARE_HUMAN_KEYED_SUPPORT_SITE_MM as SITE_MM } from "./PREPARE_HUMAN_KEYED_SUPPORT_SITE_MM";
import { orderHumanKeyedSelfSupports } from "./orderHumanKeyedSelfSupports";
import { prepareHumanKeyedSelfSupport } from "./prepareHumanKeyedSelfSupport";
import { prepareHumanKeyedSelfSupportSeed } from "./prepareHumanKeyedSelfSupportSeed";
import { prepareHumanKeyedSelfSupportTrack } from "./prepareHumanKeyedSelfSupportTrack";
import { prepareHumanKeyedSupportBearing } from "./prepareHumanKeyedSupportBearing";
import { prepareHumanKeyedSupportContact } from "./prepareHumanKeyedSupportContact";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportFlights as prepareFlights } from "./prepareHumanKeyedSupportFlights";
import { prepareHumanKeyedSupportHand } from "./prepareHumanKeyedSupportHand";
import { prepareHumanKeyedSupportPivot } from "./prepareHumanKeyedSupportPivot";
import { prepareHumanKeyedSupportKnees } from "./prepareHumanKeyedSupportKnees";
import { prepareHumanKeyedSupportRegistration } from "./prepareHumanKeyedSupportRegistration";
import { prepareHumanKeyedSupportSwing } from "./prepareHumanKeyedSupportSwing";
import { prepareHumanKeyedSupportSwingTimes } from "./prepareHumanKeyedSupportSwingTimes";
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
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const end: number = props.phases.end;
  if (end <= 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "contacts",
      value: end,
      reason: "a supported action needs a positive duration",
      fix: "give the support at least one moving or holding phase",
    }]);
  // The entered supports bear only until the first stated one opens, so a
  // support states at least one (`ISupport.contacts`).
  if (props.contacts.length === 0)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "contacts",
      value: props.contacts,
      reason: "a support states at least one contact for the entered supports to hand the body to",
      fix: "state the contacts that bear the body, or keep the entered stance with a hold",
    }]);
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const entered: IAutoMovieMotionHumanPosture["joints"] = {
    ...entry.posture.joints,
  };
  for (const joint of entry.pose.joints)
    entered[joint.bone] =
      [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  const preferred: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {},
    joints: entered,
  };
  let contacts: IHumanKeyedSupportContact[] = [];
  const planes: Map<IAutoMovieHumanoidSurfaces.IFrame, IAutoMovieHumanoidSurfaces.IFrame> = new Map();
  function bind<Named extends string>(
    phases: Pick<IAutoMovieMotionHumanBase.ISupport<Named>["phases"], "time" | "end">,
    contact: IAutoMovieMotionHumanBase.ISupportContact<Named>,
    index: number,
  ): IHumanKeyedSupportContact | undefined {
    const prepared: IAutoMovieResult<ReturnType<typeof prepareHumanKeyedSupportContact>, IAutoMovieMotionError, null> = readHumanValidation(
      context,
      () =>
        prepareHumanKeyedSupportContact(context, phases, contact, index, planes),
    );
    if (prepared.success) warnings.push(...(prepared.value.warnings ?? []));
    if (!prepared.success) errors.push(...prepared.errors);
    else if (!prepared.value.success) errors.push(...prepared.value.errors);
    else return prepared.value.value;
    return undefined;
  }
  for (const [index, contact] of props.contacts.entries()) {
    const bound: IHumanKeyedSupportContact | undefined = bind(
      props.phases,
      contact,
      index,
    );
    if (bound !== undefined) contacts.push(bound);
  }
  // The entered supports bear until the first stated one opens. They are let go
  // there, so the posture of that instant answers to the stated ones alone.
  const opening: number = Math.min(
    end,
    ...contacts.map((contact: IHumanKeyedSupportContact): number => contact.start),
  );
  if (opening > 0 && errors.length === 0)
    for (const contact of declareEnteredSupports(context, "opening")) {
      const bound: IHumanKeyedSupportContact | undefined = bind(
        { end, time: (): number => opening },
        contact,
        props.contacts.length,
      );
      if (bound !== undefined)
        contacts.push({ ...bound, index: contacts.length, entered: true });
    }
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const keys: IPreferred[] = [];
  const readPosture: ReturnType<typeof prepareSupportPostures> =
    prepareSupportPostures(context, preferred);
  // Keys that repeat one authored posture on one heading share its reading, so a
  // return to the same stationary supports is fitted once.
  const shapes: Map<unknown, ISupportKeyPosture[]> = new Map();
  let prior: number = -Infinity;
  for (const [i, key] of (props.keys ?? []).entries()) {
    const timing: IAutoMovieResult<number, IAutoMovieMotionError, null> = readHumanValidation(
      context,
      () => props.phases.time(key.time),
    );
    if (!timing.success) {
      errors.push(...timing.errors);
      continue;
    }
    const time: number = timing.value;
    if (time < 0 || time > end || time <= prior) {
      errors.push(...parameter(context, `keys[${i}].time`, time,
        "the posture keys must increase inside the action",
        "give each posture a later instant inside the action",
      ).errors);
      continue;
    }
    prior = time;
    const seat: ReturnType<IHumanKeyedSupportContact["at"]> | undefined =
      contacts
        .find(
          (contact: IHumanKeyedSupportContact): boolean =>
            contact.seat === true && contact.start <= time && time <= contact.end,
        )
        ?.at(time);
    const read: IAutoMovieResult<ReturnType<typeof readPosture>, IAutoMovieMotionError, null> = readHumanValidation(
      context,
      () =>
        readPosture(
          key,
          `keys[${i}]`,
          time,
          seat?.success === true
            ? humanFrameHeading(seat.value.rotation)
            : undefined,
        ),
      time,
    );
    if (!read.success) {
      errors.push(...read.errors);
      continue;
    }
    if (!read.value.success) {
      errors.push(...read.value.errors);
      continue;
    }
    warnings.push(...(read.value.warnings ?? []));
    const { uses, ...shape } = read.value.value;
    variations.push(...uses);
    const alike: ISupportKeyPosture[] = shapes.get(key.posture) ?? [];
    shapes.set(key.posture, alike);
    const shared: ISupportKeyPosture | undefined = alike.find(
      (other: ISupportKeyPosture): boolean =>
        other.mirrored === (key.mirrored === true) &&
        other.posture.yaw === shape.posture.yaw,
    );
    const posture: ISupportKeyPosture = shared ?? {
      ...shape,
      mirrored: key.mirrored === true,
    };
    if (shared === undefined) alike.push(posture);
    const centre: ReturnType<typeof settleSupportCentre> | undefined =
      key.centre === undefined
        ? undefined
        : settleSupportCentre(context, `keys[${i}].centre`, key.centre, time);
    if (centre?.success === false) {
      errors.push(...centre.errors);
      continue;
    }
    variations.push(...(centre?.value?.uses ?? []));
    keys.push({
      index: i,
      name: key.time,
      time,
      posture,
      ...(key.angles === undefined ? {} : { angles: key.angles }),
      ...(key.stop === undefined ? {} : { stop: key.stop }),
      ...(centre?.value === undefined ? {} : { centre: centre.value.centre }),
    });
  }
  const relativeContacts: IHumanKeyedSelfSupport[] = [];
  for (const [index, contact] of (props.selfContacts ?? []).entries()) {
    const prepared: IAutoMovieResult<ReturnType<typeof prepareHumanKeyedSelfSupport>, IAutoMovieMotionError, null> = readHumanValidation(
      context,
      () => prepareHumanKeyedSelfSupport(context, props.phases, contact, index),
    );
    if (prepared.success) warnings.push(...(prepared.value.warnings ?? []));
    if (!prepared.success) errors.push(...prepared.errors);
    else if (!prepared.value.success) errors.push(...prepared.value.errors);
    else relativeContacts.push(prepared.value.value);
  }
  if (errors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors }, { warnings });
  const ordered: ReturnType<typeof orderHumanKeyedSelfSupports> = orderHumanKeyedSelfSupports(
    context,
    relativeContacts,
  );
  if (!ordered.success) return withContactWarnings(ordered, { warnings });
  const selfContacts: readonly IHumanKeyedSelfSupport[] = ordered.value;
  for (const contact of contacts) {
    if (contact.friction === undefined) continue;
    const frame: IAutoMovieRigidTransform | undefined = contact.fixed;
    if (props.balance === "free" || frame === undefined ||
        AutoMovieCoreQuaternion.rotateVector(frame.rotation, UP).y < 1 - 1e-12) {
      errors.push(...humanValidationFailure(context, [{
        kind: "base", axis: `contacts[${contact.index}].friction`, value: contact.friction,
        reason: "only static horizontal supports admit a friction coefficient here",
        fix: "omit the coefficient or use a stationary horizontal support",
      }], contact.start, frame?.position).errors);
    }
  }
  for (const contact of selfContacts) {
    const axis = `selfContacts[${contact.index}]`;
    if (contacts.some((external: IHumanKeyedSupportContact): boolean =>
      external.start <= contact.end && contact.start <= external.end &&
      HUMAN_LIMB_ORDER_OWNERS[humanLimbOrderOwner(external.frame.bone)]?.limb === contact.limb,
    ))
      errors.push(...parameter(context, axis, contact.limb, "the same limb already has an external contact in this window", "give this limb separate times for the two goals", contact.start).errors);
  }
  const boundaries: Set<number> = new Set([0, end]);
  for (const contact of contacts) {
    boundaries.add(contact.start);
    boundaries.add(contact.end);
  }
  const phases: readonly number[] = [...boundaries].sort(
    (a: number, b: number): number => a - b,
  );
  const preparedFlights: ReturnType<typeof prepareFlights> = prepareFlights(
    context,
    props.phases,
    props.flights ?? [],
    contacts,
  );
  if (!preparedFlights.success)
    return withContactWarnings({ ...preparedFlights, errors: [...errors, ...preparedFlights.errors] }, { warnings });
  warnings.push(...(preparedFlights.warnings ?? []));
  const flights: readonly IFlight[] = preparedFlights.value;
  /** The flight a second lies strictly inside, if any. */
  function flying(time: number): IFlight | undefined {
    return flights.find(
      (flight: IFlight): boolean => flight.start < time && time < flight.end,
    );
  }
  for (let i: number = 1; i < phases.length; ++i) {
    const start: number = phases[i - 1]!;
    // No contact bears through a declared flight.
    if (
      flights.some((flight: IFlight): boolean => flight.start <= start && start < flight.end)
    )
      continue;
    if (
      !contacts.some((contact: IHumanKeyedSupportContact): boolean => contact.start <= start && start < contact.end)
    )
      errors.push(...humanValidationFailure(context, [{
        kind: "parameter", axis: "contacts", value: start,
        reason: `no support bears from ${start} s`,
        fix: "keep a support open throughout each transfer, or declare the interval a flight",
      }], start).errors);
  }
  for (const key of keys) {
    if (key.stop === true && flying(key.time) !== undefined)
      errors.push(...humanValidationFailure(context, [{
        kind: "parameter", axis: `keys[${key.index}].stop`, value: true,
        reason: "a body in flight cannot come to rest",
        fix: "let the posture pass inside the flight, or move it to the take-off or the landing",
      }], key.time).errors);
  }
  if (errors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors }, { warnings });
  const fit: ReturnType<typeof prepareHumanBodyFitFit> = prepareHumanBodyFitFit(
    { body },
    undefined,
    "support",
  );
  const resolve: ReturnType<typeof prepareResolveHumanPosture> = prepareResolveHumanPosture(
    body,
  );
  const frames: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const tangles: ReturnType<typeof prepareTangles> = prepareTangles(body);
  const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
    body.massModel,
  );
  const feet: ReturnType<typeof prepareReadHumanFoot> = prepareReadHumanFoot(
    body,
  );
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] = AutoMovieCoreMath.prepareConvexHull2D();
  const legGoals: Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanLegGoalAt>> = {
    left: prepareHumanLegGoalAt(body, "left"),
    right: prepareHumanLegGoalAt(body, "right"),
  };
  const placeRelative: ReturnType<typeof prepareHumanKeyedSelfSupportSeed> =
    prepareHumanKeyedSelfSupportSeed(body, resolve, frames);
  const register: ReturnType<typeof prepareHumanKeyedSupportRegistration> =
    prepareHumanKeyedSupportRegistration(resolve, frames);
  const bendKnees: ReturnType<typeof prepareHumanKeyedSupportKnees> =
    prepareHumanKeyedSupportKnees(resolve, frames);
  const prepareBearing: ReturnType<typeof prepareHumanKeyedSupportBearing> =
    prepareHumanKeyedSupportBearing(body);
  /** A fit that keeps the angles a shape leaves out within its share of their ranges. */
  const bounded: Map<ISupportKeyPosture, ReturnType<typeof prepareHumanBodyFitFit>> = new Map();
  function fitOf(
    shape: ISupportKeyPosture | undefined,
  ): ReturnType<typeof prepareHumanBodyFitFit> {
    if (shape?.within === undefined) return fit;
    let own: ReturnType<typeof prepareHumanBodyFitFit> | undefined =
      bounded.get(shape);
    if (own === undefined) {
      own = prepareHumanBodyFitFit(
        {
          body,
          share: (variable): number =>
            variable.kind === "angle" && !shape.stated.has(variable.bone)
              ? shape.within!
              : 1,
        },
        undefined,
        "support",
      );
      bounded.set(shape, own);
    }
    return own;
  }
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)(0);
  /** Where each planted foot came down, as its first fitted posture set it. */
  const plants: Map<IHumanKeyedSupportContact, IAutoMovieRigidTransform> =
    new Map();
  /** Every second fitted so far; a landing is fitted before the swing to it. */
  const fits: Map<number, IKey> = new Map();
  function before(time: number): IKey | undefined {
    let last: IKey | undefined;
    for (const fitted of fits.values())
      if (fitted.time < time && (last === undefined || fitted.time > last.time))
        last = fitted;
    return last;
  }
  /** The contacts bearing at a second, with the entered ones let go at its end. */
  function bearing(time: number): IHumanKeyedSupportContact[] {
    return contacts.filter(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.start <= time &&
        (contact.entered === true && contact.end < end
          ? time < contact.end
          : time <= contact.end),
    );
  }
  let swings: readonly ISwing[] = [];
  /** The path of each foot's swing whose two ends are fitted. */
  const paths: Map<ISwing, (time: number) => IAutoMovieMotionHumanFoot.IPlacement> =
    new Map();
  // A return to a fixed support may have an intervening posture, or repeat in
  // later cycles on distinct contact objects with identical fixed geometry.
  const fixedByShape: Map<IHumanFixedSupportKey["shape"], IHumanFixedSupportKey[]> = new Map();
  function sameFixedContact(
    a: IHumanKeyedSupportContact,
    b: IHumanKeyedSupportContact,
  ): boolean {
    if (a === b) return true;
    if (
      a.wholeFoot !== b.wholeFoot ||
      a.window.part !== b.window.part ||
      a.window.kind !== b.window.kind ||
      a.frame.bone !== b.frame.bone ||
      a.fixed === undefined ||
      b.fixed === undefined
    )
      return false;
    return (
      a.frame.point.x === b.frame.point.x &&
      a.frame.point.y === b.frame.point.y &&
      a.frame.point.z === b.frame.point.z &&
      a.frame.normal.x === b.frame.normal.x &&
      a.frame.normal.y === b.frame.normal.y &&
      a.frame.normal.z === b.frame.normal.z &&
      a.fixed.position.x === b.fixed.position.x &&
      a.fixed.position.y === b.fixed.position.y &&
      a.fixed.position.z === b.fixed.position.z &&
      a.fixed.rotation.x === b.fixed.rotation.x &&
      a.fixed.rotation.y === b.fixed.rotation.y &&
      a.fixed.rotation.z === b.fixed.rotation.z &&
      a.fixed.rotation.w === b.fixed.rotation.w
    );
  }
  const posed: IKey[] = [];
  // A part whose place no target or instant states lands where the first posture
  // stated while it bears needs it: a toe set down before a kneel is already
  // behind the hips that the kneel lowers.
  contacts = contacts.map((contact): IHumanKeyedSupportContact => {
    const { unplaced, entered }: IHumanKeyedSupportContact = contact;
    if (
      unplaced === undefined ||
      entered === true ||
      props.contacts[contact.index]?.strideFor !== undefined
    )
      return contact;
    const first: IPreferred | undefined = keys.find(
      ({ time }): boolean => contact.start <= time && time <= contact.end,
    );
    return first === undefined
      ? contact
      : { ...contact, unplaced: { ...unplaced, decided: first.time } };
  });
  // Settle the places the postures decide, in the order they decide them. Every
  // contact bearing there is fitted together, so parts that land at one instant
  // land where one posture puts them all.
  const deciding: readonly number[] = [
    ...new Set(
      contacts.flatMap(({ unplaced }): number[] =>
        unplaced === undefined ? [] : [unplaced.decided],
      ),
    ),
  ].sort((a: number, b: number): number => a - b);
  for (const time of deciding) {
    const fitted: IKey | undefined = fitAt(time);
    if (fitted === undefined)
      return withContactWarnings({ success: false, value: null, errors }, { warnings });
    const bones: IAutoMovieResolvedBones = frames(resolve(fitted.posture).pose);
    const settled: IHumanKeyedSupportContact[] = [];
    for (const contact of contacts) {
      if (contact.unplaced?.decided !== time) {
        settled.push(contact);
        continue;
      }
      const placed: ReturnType<typeof placeSupportContact> =
        placeSupportContact(contact, bones, preferred.yaw);
      if (!placed.success)
        return withContactWarnings(placed, { warnings });
      settled.push(placed.value);
    }
    contacts = settled;
    // The posture stands only if every place it bears on is settled now.
    const goals: IGoal[] = bearing(time).flatMap((contact): IGoal[] => {
      const at: ReturnType<typeof contact.at> | undefined =
        contact.unplaced === undefined ? contact.at(time) : undefined;
      return at?.success === true ? [{ contact, frame: at.value }] : [];
    });
    if (goals.length === bearing(time).length) {
      const posture: IAutoMovieMotionHumanPosture = closePlants(
        fitted.posture,
        goals,
      );
      fits.set(time, { ...fitted, posture, root: turnHumanPosture(posture) });
    } else fits.delete(time);
  }
  // A part that leaves its support for a flight flies with the body; it
  // swings over no gap of its own.
  const crossing: ReturnType<typeof prepareSwings> = prepareSwings(
    contacts,
    keys.map((key: IPreferred): number => key.time),
  );
  if (!crossing.success) return withContactWarnings(crossing, { warnings });
  warnings.push(...(crossing.warnings ?? []));
  swings = crossing.value.filter(
    (swing: ISwing): boolean => flying(swing.time) === undefined,
  );
  const held: boolean =
    keys.length === 0 &&
    selfContacts.length === 0 &&
    phases.length === 2 &&
    contacts.every((contact: IHumanKeyedSupportContact): boolean => contact.fixed !== undefined);
  const times: readonly number[] = held
    ? [0]
    : [...new Set([
        ...phases,
        ...selfContacts.flatMap((
          { start, end }: IHumanKeyedSelfSupport,
        ): number[] => [start, end]),
        ...contacts.flatMap(({ load }: IHumanKeyedSupportContact): number[] =>
          load === undefined ? [] : [load.start, load.end],
        ),
        ...keys.map((key: IPreferred): number => key.time),
        ...swings.map((swing: ISwing): number => swing.time),
      ])].sort((a: number, b: number): number => a - b);
  // A foot's path runs from the posture it leaves to the one it lands in, so
  // the postures under a swing are fitted after both.
  const under = (time: number): boolean =>
    swings.some(
      (swing: ISwing): boolean =>
        swing.side !== undefined &&
        swing.start < time &&
        time < swing.contact.start,
    );
  for (const time of [
    ...times.filter((time: number): boolean => !under(time)),
    ...times.filter(under),
  ]) {
    const fitted: IKey | undefined = fits.get(time) ?? fitAt(time);
    if (fitted === undefined) continue;
    fits.set(time, fitted);
    posed.push(fitted);
  }
  posed.sort((a: IKey, b: IKey): number => a.time - b.time);
  if (errors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors }, { warnings });

  const laid: ReturnType<typeof lay> = lay(
    refineSupportKeys({
      keys: posed,
      play: (
        keys: readonly IKey[],
      ): ReturnType<typeof evaluatorPrepareRead> | undefined => {
        const played: ReturnType<typeof lay> = lay(keys);
        return played.success
          ? evaluatorPrepareRead(body, {
              ...prepareHumanPart({ tracks: played.value }),
              end,
              interrupts: {},
            })
          : undefined;
      },
      fault: faultBetween,
      between: fitBetween,
      split: splitBetween,
      alike: (a, b): boolean => {
        const [own, other] = [borne(a), borne(b)];
        const [feet, others] = [a, b].map(({ from, to }) =>
          swungAt((from.time + to.time) / 2),
        );
        return (
          own.length === other.length &&
          own.every((contact, i): boolean => sameFixedContact(contact, other[i]!)) &&
          feet!.length === others!.length &&
          feet!.every(
            ({ ankle }, i): boolean =>
              AutoMovieCoreVector3.distance(ankle, others![i]!.ankle) <=
              AutoMovieCoreFilmTolerance.REFINEMENT,
          )
        );
      },
    }),
  );
  if (!laid.success) return withContactWarnings(laid, { warnings });
  warnings.push(...(laid.warnings ?? []));
  const swung: ReturnType<typeof carry> = carry(laid.value);
  if (!swung.success) return withContactWarnings(swung, { warnings });
  warnings.push(...(swung.warnings ?? []));
  return publish([...laid.value, ...swung.value]);

  /**
   * The path of a foot from the posture it leaves to the one it lands in;
   * absent until both are fitted. Every fit, check and track of the swing reads
   * this one path.
   */
  function pathOf(
    swing: ISwing,
  ): ((time: number) => IAutoMovieMotionHumanFoot.IPlacement) | undefined {
    const { side, start, contact }: ISwing = swing;
    if (side === undefined) return undefined;
    const known = paths.get(swing);
    if (known !== undefined) return known;
    const [from, to] = [start, contact.start].map(
      (time: number): IAutoMovieMotionHumanFoot.IPlacement | undefined => {
        const fitted: IKey | undefined = fits.get(time);
        if (fitted === undefined) return undefined;
        const foot: IAutoMovieResolvedBone = frames(
          resolve(fitted.posture).pose,
        )[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
        return { ankle: foot.worldPosition, rotation: foot.worldRotation };
      },
    );
    if (from === undefined || to === undefined) return undefined;
    const at: ReturnType<typeof prepareHumanFootSwing> = prepareHumanFootSwing(
      body, side, from, to, contact.lift, HUMAN_FOOT_BEARING,
    );
    const path = (time: number): IAutoMovieMotionHumanFoot.IPlacement =>
      at((time - start) / (contact.start - start));
    paths.set(swing, path);
    return path;
  }

  /** The feet on their way between two supports at a second. */
  function swungAt(time: number): readonly ISwung[] {
    return swings.flatMap((swing: ISwing): ISwung[] => {
      const { side, start, contact }: ISwing = swing;
      if (side === undefined || time <= start || contact.start <= time)
        return [];
      const path: ReturnType<typeof pathOf> = pathOf(swing);
      return path === undefined ? [] : [{ side, contact, ...path(time) }];
    });
  }

  /** The seconds strictly between two that a swinging foot is keyed at. */
  function swingFramesBetween(from: number, to: number): number[] {
    return swings.flatMap(({ side, start, contact }: ISwing): number[] =>
      side === undefined
        ? []
        : prepareHumanKeyedSupportSwingTimes(start, contact.start).filter(
            (time: number): boolean => from < time && time < to,
          ),
    );
  }

  /**
   * Where a span is checked and divided: at the keyed second of a swinging
   * foot nearest its middle, so the leg's track keys a fitted body, else at
   * its middle while it is longer than two frames.
   */
  function splitBetween(from: IKey, to: IKey): number | undefined {
    const middle: number = (from.time + to.time) / 2;
    const frames: number[] = swingFramesBetween(from.time, to.time);
    if (frames.length !== 0)
      return frames.reduce((a: number, b: number): number =>
        Math.abs(b - middle) < Math.abs(a - middle) ? b : a,
      );
    return to.time - from.time <= 2 * AutoMovieCoreVelocityDt
      ? undefined
      : middle;
  }

  /** What the fit holds of a swinging foot: its ankle and its attitude. */
  function swungTarget(
    { side, ankle, rotation }: ISwung,
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget {
    return {
      bone: `${side}Foot`,
      goal: ZERO,
      frame: { position: ankle, rotation },
      rotation: AutoMovieCoreQuaternion.identity(),
    };
  }

  /** The posture displayed at a second, its swinging feet on their paths. */
  function postureAt(
    read: ReturnType<typeof evaluatorPrepareRead>,
    time: number,
  ): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = read(
      time, [], undefined, entry.posture,
    );
    const swung: readonly ISwung[] = swungAt(time);
    if (swung.length === 0) return posture;
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const { side, ankle, rotation } of swung)
      limbs[`${side}Leg`] = {
        ...legGoals[side](posture, ankle, rotation, false),
        rotation,
      };
    return { ...posture, limbs };
  }

  /** Lay the tracks of the swinging feet over the refined keys. */
  function carry(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedTrack[], IAutoMovieMotionError, null> {
    const value: IAutoMovieMotionHumanPreparedTrack[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    const errors: IAutoMovieMotionError[] = [];
    const read: ReturnType<typeof evaluatorPrepareRead> = evaluatorPrepareRead(
      body,
      { ...prepareHumanPart({ tracks: [...tracks] }), end, interrupts: {} },
    );
    for (const swing of swings) {
      const { side, start, contact }: ISwing = swing;
      const path: ReturnType<typeof pathOf> = pathOf(swing);
      if (side === undefined || path === undefined) continue;
      const track: ReturnType<typeof prepareHumanKeyedSupportSwing> =
        prepareHumanKeyedSupportSwing(
          context,
          { side, start, end: contact.start },
          path,
          (time: number) => postureAt(read, time),
          resolve,
          frames,
        );
      warnings.push(...(track.warnings ?? []));
      if (track.success) value.push(track.value);
      else
        errors.push(
          ...track.errors.map(
            (error: IAutoMovieMotionError): IAutoMovieMotionError =>
              locateTrackFinding(error, start),
          ),
        );
    }
    return withContactWarnings(
      errors.length === 0
        ? { success: true, value }
        : { success: false, value: null, errors },
      { warnings },
    );
  }

  /** Fit one second, collecting its findings. */
  function fitAt(time: number): IKey | undefined {
    const fitted: IAutoMovieResult<ReturnType<typeof fitKey>, IAutoMovieMotionError, null> = readHumanValidation(
      context,
      () => fitKey(time),
      time,
    );
    if (!fitted.success) errors.push(...fitted.errors);
    else if (!fitted.value.success) errors.push(...fitted.value.errors);
    else return fitted.value.value;
    return undefined;
  }

  /** What the fit holds of a contact: its place, and its normal while it bears. */
  function targetOf(
    { contact, frame }: IGoal,
    bears: boolean,
  ): IAutoMovieMotionHumanBodyFitTypes.ITarget {
    const named: boolean =
      (contact.window.part === "leftFoot" || contact.window.part === "rightFoot") &&
      typeof contact.window.socket === "string";
    const { unplaced } = contact;
    return {
      bone: contact.frame.bone,
      point: contact.frame.point,
      goal: ZERO,
      frame:
        bears && unplaced !== undefined
          ? faceSupportContact(contact, frame, preferred.yaw)
          : frame,
      ...(bears && unplaced !== undefined
        ? {
            axes: AXES.filter(
              (name): boolean => name === "y" || !unplaced.free.includes(name),
            ),
          }
        : {}),
      // A whole-foot plant or region holds its surface normal against the
      // support; a named heel, ball or toe bears at that point alone and lets
      // the foot pitch about it (long-sit heels, burpee crouch balls, the toes
      // behind a kneel).
      ...(bears && contact.window.kind !== "pivot" && !named
        ? { normal: { local: contact.frame.normal, world: INWARD } }
        : {}),
    };
  }

  function fitKey(
    time: number,
  ): IAutoMovieResult<IKey, IAutoMovieMotionError, null> {
    const stated: IPreferred | undefined = keys
      .filter((key: IPreferred): boolean => key.time <= time)
      .at(-1);
    const shape: ISupportKeyPosture | undefined = stated?.posture;
    const fit: ReturnType<typeof prepareHumanBodyFitFit> = fitOf(shape);
    const aimed: IPreferred["centre"] =
      stated?.time === time ? stated.centre : undefined;
    const relative = selfContacts.filter(
      ({ start, end }: IHumanKeyedSelfSupport): boolean => start <= time && time <= end,
    );
    const angles = stated?.time === time ? stated.angles : undefined;
    const aloft = flying(time) !== undefined;
    // In flight no support bears: the joints take the stated posture, and the
    // arc laid below once the take-off and the landing are fitted places the
    // root.
    if (aloft && relative.length === 0 && (angles?.length ?? 0) === 0) {
      const posture: IAutoMovieMotionHumanPosture = shape?.posture ?? preferred;
      return {
        success: true,
        value: {
          time,
          type: "pass",
          posture,
          root: turnHumanPosture(posture),
          aloft: true,
        },
      };
    }
    const active: readonly IHumanKeyedSupportContact[] = aloft
      ? []
      : bearing(time);
    const settled: IGoal[] = [];
    for (const contact of active) {
      const reading: ReturnType<typeof contact.at> = contact.at(time);
      warnings.push(...(reading.warnings ?? []));
      if (!reading.success) return reading;
      settled.push({ contact, frame: reading.value });
    }
    const lifted: readonly IGoal[] = swings.flatMap(
      ({ contact, frame, time: middle }: ISwing): IGoal[] =>
        middle === time && frame !== undefined ? [{ contact, frame }] : [],
    );
    const swung: readonly ISwung[] = aloft ? [] : swungAt(time);
    const stop: boolean = (stated?.time === time ? stated.stop : undefined) ??
      boundaries.has(time);
    const type: IKey["type"] = stop ? "stop" : "pass";
    // A contact and its release often name the very same stationary pose.
    // Check the actual active objects after reading their diagnostics.
    const fixed: boolean = !aloft && relative.length === 0 && lifted.length === 0 &&
      swung.length === 0 && angles === undefined && aimed === undefined && active.every((
        c: IHumanKeyedSupportContact,
      ): boolean =>
        c.fixed !== undefined && c.unplaced === undefined && c.load === undefined,
      );
    const candidates: readonly IHumanFixedSupportKey[] | undefined =
      fixed ? fixedByShape.get(shape) : undefined;
    const previous: IHumanFixedSupportKey | undefined = candidates?.find(
      (entry: IHumanFixedSupportKey): boolean =>
        active.length === entry.contacts.length &&
        active.every((c: IHumanKeyedSupportContact, i: number): boolean =>
          sameFixedContact(c, entry.contacts[i]!),
        ),
    );
    if (previous !== undefined)
      return { success: true, value: { time, type, posture: previous.posture, root: previous.root } };
    const goals: readonly IGoal[] = [
      ...settled,
      ...lifted,
      ...swung.map(({ contact, ankle, rotation }: ISwung): IGoal => ({
        contact,
        frame: { position: ankle, rotation },
      })),
    ];
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...settled.map((goal: IGoal) => targetOf(goal, true)),
      ...lifted.map((goal: IGoal) => targetOf(goal, false)),
      ...swung.map(swungTarget),
      ...relative.map((
        { target }: IHumanKeyedSelfSupport,
      ): IAutoMovieMotionHumanBodyFitTypes.ITarget => target),
      ...(shape?.upright === undefined
        ? []
        : [
            {
              bone: shape.upright,
              goal: ZERO,
              axes: [],
              rotation: uprightOf(shape.upright, shape.posture.yaw),
            },
          ]),
    ];
    const targetAxis = (index: number): string => {
      const contact: IHumanKeyedSupportContact | undefined =
        goals[index]?.contact;
      if (contact !== undefined)
        return contact.entered === true
          ? "contacts"
          : `contacts[${contact.index}].target`;
      const own: IHumanKeyedSelfSupport | undefined =
        relative[index - goals.length];
      return own === undefined
        ? `keys[${stated?.index ?? 0}].posture.upright`
        : `selfContacts[${own.index}].on`;
    };
    let keySeed: IAutoMovieMotionHumanPosture = shape?.posture ?? preferred;
    // Floor-bearing palms that omit finger or wrist joints inherit curled
    // standing fingers (~50 mm below the palm plane) or straight wrists
    // (fingers stabbing ~150 mm into the floor when inverted). Default any
    // unauthored palm-hand finger/wrist joints on floor palm contacts to a flat
    // extended bearing hand while preserving every caller-authored angle.
    const authored = (bone: string): boolean =>
      shape?.stated.has(bone as AutoMovieHumanoidBone) === true;
    let palmJoints: IAutoMovieMotionHumanPosture["joints"] | undefined;
    for (const { contact, frame } of settled) {
      if (
        (contact.window.part !== "leftHand" &&
          contact.window.part !== "rightHand") ||
        contact.window.kind === "grip" ||
        contact.gripSocket === true ||
        Math.abs(frame.position.y) > AutoMovieCoreFilmTolerance.SITE
      )
        continue;
      const side: AutoMovieHumanSide =
        contact.window.part === "leftHand" ? "left" : "right";
      const flat: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
        side,
        "flat",
      );
      const next: IAutoMovieMotionHumanPosture["joints"] = palmJoints ??
        { ...keySeed.joints };
      for (const [bone, angle] of Object.entries(flat)) {
        if (!authored(bone))
          (next as Record<string, readonly [number, number, number]>)[bone] =
            angle!;
      }
      const handBone: `${AutoMovieHumanSide}Hand` = `${side}Hand`;
      if (
        !authored(handBone) &&
        (keySeed.joints[handBone]?.[0] ?? 0) > -30
      ) {
        next[handBone] = [-75, 0, 0];
        const forearmBone: `${AutoMovieHumanSide}LowerArm` = `${side}LowerArm`;
        if (!authored(forearmBone))
          next[forearmBone] = [keySeed.joints[forearmBone]?.[0] ?? 5, 0, 45];
      }
      palmJoints = next;
    }
    if (palmJoints !== undefined) keySeed = { ...keySeed, joints: palmJoints };
    if (shape?.within !== undefined)
      keySeed = narrowSupportPosture(keySeed, shape.stated, shape.within);
    keySeed = bendKnees(keySeed, settled);
    const former: IKey | undefined = before(time);
    const registered: IAutoMovieMotionHumanPosture = register(
      keySeed,
      settled,
      former?.posture ?? preferred,
    );
    const seed: IAutoMovieMotionHumanPosture = placeRelative(
      registered,
      relative,
    );
    const balancePoints: ReturnType<typeof prepareBalancePoints> | undefined =
      props.balance === "free" || aloft
        ? undefined
        : prepareBalancePoints(settled, time);
    const unshared: readonly IAutoMovieMotionError[] = admitLoads(settled, time);
    if (unshared.length !== 0)
      return { success: false, value: null, errors: [...unshared] };
    // A wall fixes the trunk's height and normal. First place it and the
    // soles, then counterbalance with the unoccupied arms. Pulling the arms
    // toward their hanging rest throughout can strand the back below its site.
    const back: boolean = balancePoints !== undefined && targets.length === 3 &&
      settled.length === 3 && (angles?.length ?? 0) === 0 &&
      active.filter((c: IHumanKeyedSupportContact): boolean => c.wholeFoot).length === 2 &&
      active.some((c: IHumanKeyedSupportContact): boolean => c.window.part === "back");
    const posture: IAutoMovieMotionHumanPosture = back && balancePoints !== undefined
      ? counterbalanced(seed, targets, balancePoints)
      : seed;
    function withinLimits(
      candidate: IAutoMovieMotionHumanBodyFitTypes.IResult,
    ): boolean {
      if (!candidate.feasible) return false;
      for (const residual of candidate.residuals)
        if (
          residual.point > SITE_MM ||
          residual.turn > AutoMovieCoreFilmTolerance.SITE_ATTITUDE
        )
          return false;
      return true;
    }
    const measured: Pick<IAutoMovieMotionHumanBodyFitTypes.IProps, "angles" | "centre"> = {
      ...(angles === undefined ? {} : { angles }),
      ...(aimed === undefined ? {} : { centre: aimed }),
    };
    let result: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
      { posture, targets, ...measured },
      balancePoints,
    );
    if (relative.length > 0 && !withinLimits(result)) {
      const unseeded: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
        {
          posture: registered,
          targets,
          ...measured,
        },
        balancePoints,
      );
      if (withinLimits(unseeded)) result = unseeded;
    }
    if (balancePoints !== undefined && !withinLimits(result)) {
      const forearm: IGoal | undefined = settled.find(
        (goal: IGoal): boolean =>
          goal.contact.window.part === "leftLowerArm" ||
          goal.contact.window.part === "rightLowerArm",
      );
      if (forearm !== undefined) {
        const side: AutoMovieHumanSide =
          forearm.contact.window.part === "leftLowerArm" ? "left" : "right";
        const bentArm: IAutoMovieMotionHumanPosture = {
          ...posture,
          joints: {
            ...posture.joints,
            [`${side}UpperArm`]: [35, 20, -15],
            [`${side}LowerArm`]: [40, 0, 0],
          },
        };
        const fromBent: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
          {
            posture: bentArm,
            targets,
            ...measured,
          },
          balancePoints,
        );
        if (withinLimits(fromBent)) result = fromBent;
      }
    }
    const priorKey: IAutoMovieMotionHumanPosture | undefined = former?.posture;
    if (priorKey !== undefined && !withinLimits(result)) {
      const continued: IAutoMovieMotionHumanBodyFitTypes.IResult = fit(
        {
          posture,
          start: priorKey,
          targets,
          ...measured,
        },
        balancePoints,
      );
      if (withinLimits(continued)) result = continued;
    }
    let failed: number = -1;
    let violation: number = 1;
    for (const [i, residual] of result.residuals.entries()) {
      const error: number = Math.max(
        residual.point / SITE_MM,
        residual.turn / AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
      );
      if (error <= violation) continue;
      failed = i;
      violation = error;
    }
    if (failed !== -1) {
      const residual: IAutoMovieMotionHumanBodyFitTypes.IResidual =
        result.residuals[failed]!;
      return humanValidationFailure(context, [{
        kind: "reach", axis: targetAxis(failed), value: residual.point / 1000,
        reason: `the contact misses by ${residual.point.toFixed(1)} mm and turns ${residual.turn.toFixed(1)} degrees at ${time} s`,
        fix: "bring the supports within reach of the same posture and align their normals",
      }], time, goals[failed]?.frame.position);
    }
    if (balancePoints !== undefined) {
      const bones: IAutoMovieResolvedBones = frames(
        resolve(result.posture).pose,
      );
      const center: IAutoMovieVector3 = centre(bones);
      const outside: number = AutoMovieCoreMath.preparePointHullDistance(
        hull(balancePoints(bones)),
      )(center);
      if (outside > AutoMovieCoreFilmTolerance.REFINEMENT)
        return humanValidationFailure(context, [{
          kind: "base", axis: "balance", value: outside,
          reason: `the centre of mass lies ${outside.toFixed(3)} m outside the support polygon at ${time} s`,
          fix: "widen the supports, adjust the posture, or use free balance",
        }], time, center);
    }
    if (!result.feasible)
      return humanValidationFailure(context, [{
        kind: "reach",
        axis: (angles?.length ?? 0) > 0
          ? `keys[${stated!.index}].angles`
          : aimed !== undefined
            ? `keys[${stated!.index}].centre`
            : targetAxis(0),
        value: time,
        reason: `no fitted posture retains these contacts within its joint and body-clearance limits at ${time} s`,
        fix: "adjust the posture or bring its supported parts nearer",
      }], time);
    const closed: IAutoMovieMotionHumanPosture = closePlants(
      restToes(result.posture, keySeed, settled),
      settled,
    );
    const root: IKey["root"] = turnHumanPosture(closed);
    if (fixed) {
      const bucket: IHumanFixedSupportKey[] = fixedByShape.get(shape) ?? [];
      bucket.push({
        shape,
        contacts: active,
        posture: closed,
        root,
      });
      fixedByShape.set(shape, bucket);
    }
    return {
      success: true,
      value: {
        time,
        type,
        posture: closed,
        root,
        ...(aloft ? { aloft: true } : {}),
      },
    };
  }

  function counterbalanced(
    seed: IAutoMovieMotionHumanPosture,
    targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
    support: ReturnType<typeof prepareBalancePoints>,
  ): IAutoMovieMotionHumanPosture {
    const placed: ReturnType<typeof fit> = fit({ posture: seed, targets });
    if (!placed.feasible) return seed;
    const at: IAutoMovieMotionHumanPosture = placed.posture;
    const bones: IAutoMovieResolvedBones = frames(resolve(at).pose);
    const distance: ReturnType<typeof AutoMovieCoreMath.preparePointHullDistance> =
      AutoMovieCoreMath.preparePointHullDistance(hull(support(bones)));
    if (distance(centre(bones)) <= 0) return at;
    const left: readonly [number, number, number] = at.joints.leftUpperArm ??
      [0, 0, 0];
    const right: readonly [number, number, number] = at.joints.rightUpperArm ??
      [0, 0, 0];
    function forward(degrees: number): IAutoMovieMotionHumanPosture {
      return {
        ...at,
        joints: {
          ...at.joints,
          leftUpperArm: [left[0] + degrees, left[1], left[2]],
          rightUpperArm: [right[0] + degrees, right[1], right[2]],
        },
      };
    }
    function outside(degrees: number): boolean {
      return distance(centre(frames(resolve(forward(degrees)).pose))) > 0;
    }
    // Stop at horizontal. The full fit below still admits every contact,
    // joint range, collision and the centre against the actual final soles.
    const limit: number = 90 - Math.max(left[0], right[0]);
    if (limit <= 0 || outside(limit)) return seed;
    return forward(
      AutoMovieCoreMath.bracketedBisection(
        outside,
        0,
        limit,
        AutoMovieCoreRomTolerance,
      ),
    );
  }
  /** The contacts that bear from one key to the next. */
  function borne(
    { from, to }: { from: IKey; to: IKey },
  ): readonly IHumanKeyedSupportContact[] {
    return contacts.filter(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.start <= from.time && to.time <= contact.end,
    );
  }

  /** The bones displayed at a second. */
  function displayedAt(
    read: ReturnType<typeof evaluatorPrepareRead>,
    time: number,
  ): IAutoMovieResolvedBones {
    return frames(resolve(postureAt(read, time)).pose);
  }

  /** Where a contact's point lies in its support's frame; absent unread. */
  function heldPoint(
    contact: IHumanKeyedSupportContact,
    bones: IAutoMovieResolvedBones,
    time: number,
  ): IAutoMovieVector3 | undefined {
    const at: ReturnType<typeof contact.at> = contact.at(time);
    if (!at.success) return undefined;
    const bone: IAutoMovieResolvedBone =
      bones[AutoMovieCoreBoneIndex[contact.frame.bone]]!;
    return AutoMovieCoreRigidTransform.prepareLocalPoint(at.value)(
      AutoMovieCoreVector3.add(
        bone.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(
          bone.worldRotation,
          contact.frame.point,
        ),
      ),
    );
  }

  /** How deep each pair of the body's parts passes into the other. */
  function depthsOf(bones: IAutoMovieResolvedBones): Map<string, number> {
    return new Map(
      tangles(bones).map(({ a, b, depth }): [string, number] => [
        a < b ? `${a}:${b}` : `${b}:${a}`,
        depth,
      ]),
    );
  }

  /** How far the parts pass beyond the depth each pair may keep. */
  function excessOf(
    bones: IAutoMovieResolvedBones,
    allowed: ReadonlyMap<string, number>,
  ): number {
    let worst: number = 0;
    for (const [pair, depth] of depthsOf(bones))
      worst = Math.max(
        worst,
        depth - Math.max(AutoMovieCoreFilmTolerance.SELF, allowed.get(pair) ?? 0),
      );
    return worst;
  }

  /**
   * What breaks at the frames between two keys: a part that leaves the place
   * where it came to bear, or parts that pass into each other deeper than at
   * either key.
   */
  function faultBetween(
    read: ReturnType<typeof evaluatorPrepareRead>,
    from: IKey,
    to: IKey,
  ): IFault | undefined {
    if (flying((from.time + to.time) / 2) !== undefined) return undefined;
    const bearers: readonly {
      contact: IHumanKeyedSupportContact;
      held: IAutoMovieVector3 | undefined;
    }[] = borne({ from, to }).map((contact) => ({
      contact,
      held: heldPoint(contact, displayedAt(read, contact.start), contact.start),
    }));
    if (bearers.length === 0) return undefined;
    const allowed: Map<string, number> = depthsOf(displayedAt(read, from.time));
    for (const [pair, depth] of depthsOf(displayedAt(read, to.time)))
      allowed.set(pair, Math.max(depth, allowed.get(pair) ?? 0));
    const count: number = Math.ceil(
      (to.time - from.time) / AutoMovieCoreVelocityDt,
    );
    // The leg's track keys a swinging foot at its own seconds, where the foot
    // must stand on its path: a leg sent there reaches it exactly or not at
    // all, so a miss past refinement is one the track cannot key.
    const keyed: ReadonlySet<number> = new Set(
      swingFramesBetween(from.time, to.time),
    );
    const seconds: readonly number[] = [
      ...Array.from(
        { length: Math.max(0, count - 1) },
        (_, i: number): number =>
          from.time + ((to.time - from.time) * (i + 1)) / count,
      ),
      ...keyed,
    ];
    let tangled: boolean = false;
    for (const time of seconds) {
      const bones: IAutoMovieResolvedBones = displayedAt(read, time);
      for (const { contact, held } of bearers) {
        const now: IAutoMovieVector3 | undefined = heldPoint(
          contact,
          bones,
          time,
        );
        if (
          held !== undefined &&
          now !== undefined &&
          AutoMovieCoreVector3.distance(held, now) >
            AutoMovieCoreFilmTolerance.SITE
        )
          return { left: true, allowed };
      }
      // A foot the hips leave behind its path breaks the swing the same way.
      for (const { side, ankle } of swungAt(time))
        if (
          AutoMovieCoreVector3.distance(
            bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition,
            ankle,
          ) > (keyed.has(time)
            ? AutoMovieCoreFilmTolerance.REFINEMENT
            : AutoMovieCoreFilmTolerance.SITE)
        )
          return { left: true, allowed };
      tangled ||= excessOf(bones, allowed) > 0;
    }
    return tangled ? { left: false, allowed } : undefined;
  }

  /** The arms that neither bear nor touch the body at a second. */
  function freeArms(time: number): readonly AutoMovieHumanSide[] {
    const taken: ReadonlySet<string | undefined> = new Set([
      ...bearing(time).map(({ frame }: IHumanKeyedSupportContact) =>
        HUMAN_LIMB_ORDER_OWNERS[humanLimbOrderOwner(frame.bone)]?.limb),
      ...selfContacts
        .filter(({ start, end }): boolean => start <= time && time <= end)
        .map(({ limb }) => limb),
    ]);
    return (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => !taken.has(`${side}Arm`),
    );
  }

  /** Fit the posture displayed between two keys back onto its supports. */
  function fitBetween(
    read: ReturnType<typeof evaluatorPrepareRead>,
    from: IKey,
    to: IKey,
    time: number,
    { left, allowed }: IFault,
  ): IKey | undefined {
    const settled: IGoal[] = [];
    for (const contact of borne({ from, to })) {
      const at: ReturnType<typeof contact.at> = contact.at(time);
      if (!at.success) return undefined;
      settled.push({ contact, frame: at.value });
    }
    const displayed: IAutoMovieMotionHumanPosture = postureAt(read, time);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...displayed.joints,
    };
    for (const joint of resolve(displayed).pose.joints)
      joints[joint.bone] =
        [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...settled.map((goal: IGoal) => targetOf(goal, true)),
      ...swungAt(time).map(swungTarget),
      ...selfContacts
        .filter(({ start, end }): boolean => start <= time && time <= end)
        .map(({ target }) => target),
    ];
    const balancePoints: ReturnType<typeof prepareBalancePoints> | undefined =
      props.balance === "free" ? undefined : prepareBalancePoints(settled, time);
    const fitted = (
      points: typeof balancePoints,
    ): IAutoMovieMotionHumanBodyFitTypes.IResult =>
      fit({ posture: { ...displayed, joints, limbs: {} }, targets }, points);
    const admitted = (
      candidate: IAutoMovieMotionHumanBodyFitTypes.IResult,
    ): boolean =>
      candidate.feasible &&
      candidate.residuals.every(
        ({ point, turn }): boolean =>
          point <= SITE_MM && turn <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE,
      );
    let result: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(balancePoints);
    // The middle mends what the span breaks: its contacts and its tangles.
    // MoveIt 2 holds a refined midpoint to the constraint it interpolates
    // (`validateAndImproveInterval`), so where the displayed frame already
    // leans past its supports, as a body falling into its next step does, the
    // middle may lean as far but no further.
    if (!admitted(result) && balancePoints !== undefined) {
      const bones: IAutoMovieResolvedBones = frames(resolve(displayed).pose);
      const shown: IAutoMovieVector3 = centre(bones);
      const outside: number = AutoMovieCoreMath.preparePointHullDistance(
        hull(balancePoints(bones)),
      )(shown);
      if (outside > AutoMovieCoreFilmTolerance.REFINEMENT)
        result = fitted((posed: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
          ...balancePoints(posed),
          shown,
        ]);
    }
    if (!admitted(result)) return undefined;
    const excess = (posture: IAutoMovieMotionHumanPosture): number =>
      excessOf(frames(resolve(posture).pose), allowed);
    let posture: IAutoMovieMotionHumanPosture = result.posture;
    let deepest: number = excess(posture);
    const free: readonly AutoMovieHumanSide[] = freeArms(time);
    if (deepest > 0 && free.length > 0) {
      const opened: IAutoMovieMotionHumanPosture =
        prepareHumanArmSwing(body, free)(posture);
      const less: number = excess(opened);
      if (less < deepest) {
        posture = opened;
        deepest = less;
      }
    }
    // A middle that is as tangled as the motion it would replace mends nothing.
    const shown: number = excess(displayed);
    if (!left && shown > 0 && deepest >= shown) return undefined;
    posture = closePlants(posture, settled);
    return { time, type: "pass", posture, root: turnHumanPosture(posture) };
  }

  /**
   * Give the toes of flat feet the angles the posture states. The fit bends
   * them to keep a sole that is still tilted within its tolerance off the
   * floor, and the sole then lies flat.
   */
  function restToes(
    posture: IAutoMovieMotionHumanPosture,
    stated: IAutoMovieMotionHumanPosture,
    settled: readonly IGoal[],
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { contact } of settled)
      if (contact.wholeFoot) {
        const toes: "leftToes" | "rightToes" =
          contact.window.part === "leftFoot" ? "leftToes" : "rightToes";
        joints[toes] = stated.joints[toes] ?? [0, 0, 0];
      }
    return { ...posture, joints };
  }

  /** Where a foot's bone stands with its sole flat on its support's frame. */
  function flushFoot(
    { frame: { point, normal } }: IHumanKeyedSupportContact,
    { position, rotation }: IAutoMovieRigidTransform,
    fitted: IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform {
    const { rotateVector, multiply }: typeof AutoMovieCoreQuaternion =
      AutoMovieCoreQuaternion;
    const turned: IAutoMovieQuaternion = multiply(
      AutoMovieCoreMath.rotationBetween(
        rotateVector(fitted, normal),
        rotateVector(rotation, INWARD),
      ),
      fitted,
    );
    return {
      position: AutoMovieCoreVector3.subtract(
        position,
        rotateVector(turned, point),
      ),
      rotation: turned,
    };
  }

  /**
   * Set the planted legs of a fitted posture to the feet their tracks hold.
   *
   * The fit places a sole within its site tolerance, while the leg's own track
   * keeps it flat where it came down. The root sinks the little that a
   * straight leg lacks of that place (Kovar, Schreiner and Gleicher 2002).
   * Written into the joints, the two agree at every key, so a foot leaves its
   * plant from the angles it was shown in.
   */
  function closePlants(
    posture: IAutoMovieMotionHumanPosture,
    settled: readonly IGoal[],
  ): IAutoMovieMotionHumanPosture {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    let bones: IAutoMovieResolvedBones | undefined;
    for (const { contact, frame } of settled) {
      const { part, kind }: typeof contact.window = contact.window;
      if (
        !contact.wholeFoot ||
        contact.fixed === undefined ||
        contact.unplaced !== undefined ||
        (kind !== "plant" && kind !== "pivot") ||
        (part !== "leftFoot" && part !== "rightFoot")
      )
        continue;
      let down: IAutoMovieRigidTransform | undefined = plants.get(contact);
      if (down === undefined) {
        bones ??= frames(resolve(posture).pose);
        down = flushFoot(
          contact,
          frame,
          bones[AutoMovieCoreBoneIndex[part]]!.worldRotation,
        );
        plants.set(contact, down);
      }
      const side: AutoMovieHumanSide = part === "leftFoot" ? "left" : "right";
      limbs[`${side}Leg`] = {
        ...legGoals[side](posture, down.position, down.rotation, true),
        rotation: down.rotation,
      };
    }
    if (Object.keys(limbs).length === 0) return posture;
    const lowered: IAutoMovieMotionHumanPosture = lower({ ...posture, limbs });
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const joint of resolve(lowered).pose.joints)
      if (
        (limbs.leftLeg !== undefined && LEG.left.has(joint.bone)) ||
        (limbs.rightLeg !== undefined && LEG.right.has(joint.bone))
      )
        joints[joint.bone] =
          [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
    return { ...posture, root: lowered.root, joints };
  }

  function locateTrackFinding(
    error: IAutoMovieMotionError,
    time: number,
  ): IAutoMovieMotionError {
    const performer: string = error.performer || context.subject;
    return {
      ...error,
      performer,
      location: {
        ...error.location,
        subject: error.location?.subject ?? performer,
        filmTime: error.location?.filmTime ?? context.offset + time,
      },
    };
  }

  /** Lay the tracks that display the fitted keys and hold what they bear on. */
  function lay(
    posed: readonly IKey[],
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedTrack[], IAutoMovieMotionError, null> {
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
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
  const g: number = AutoMovieCoreGravity.STANDARD;
  const keyed: IKey[] = [...posed];
  for (const flight of flights) {
    const off: number = keyed.findIndex(
      (at: IKey): boolean => at.time === flight.start,
    );
    const on: number = keyed.findIndex(
      (at: IKey): boolean => at.time === flight.end,
    );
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
    keyed[off] =
      { ...keyed[off]!, flown: { position: from, velocity: { x: 0, y: leaving, z: 0 } } };
    keyed[on] =
      { ...keyed[on]!, flown: { position: to, velocity: { x: 0, y: landing, z: 0 } } };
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
    if (
      flights.some((flight: IFlight): boolean => flight.start === a.time && flight.end === b.time)
    )
      continue;
    const landed: IFlight | undefined = flights.find(
      (flight: IFlight): boolean => flight.end === a.time,
    );
    const leaving: IFlight | undefined = flights.find(
      (flight: IFlight): boolean => flight.start === b.time,
    );
    const fall: number = landed === undefined
      ? 0
      : Math.max(0, -(a.flown?.velocity.y ?? 0));
    const lift: number = leaving === undefined
      ? 0
      : Math.max(0, b.flown?.velocity.y ?? 0);
    if (fall === 0 && lift === 0) continue;
    const from: IAutoMovieVector3 = a.flown?.position ?? a.root.position;
    const to: IAutoMovieVector3 = b.flown?.position ?? b.root.position;
    const span: number = b.time - a.time;
    let first: number;
    if (fall > 0 && lift > 0)
      first = (2 * (from.y -
      to.y) +
      lift * span) / (fall +
      lift);
    else if (fall > 0) {
      if (from.y - to.y >= (fall * span) / 2) continue;
      first = Math.max(span / 2, (2 * (from.y - to.y)) / fall);
    } else {
      if (to.y - from.y >= (lift * span) / 2) continue;
      first = span - Math.max(span / 2, (2 * (to.y - from.y)) / lift);
    }
    if (!(first > 0 && first < span)) {
      const flight: IFlight = (landed ?? leaving)!;
      return withContactWarnings(humanValidationFailure(context, [{
        kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
        reason: `the floor from ${a.time} s to ${b.time} s is too short to absorb the landing and push into the take-off at their rates`,
        fix: "lengthen the floor between the flights, or lower the flights",
      }], a.time, from), { warnings });
    }
    const share: number = first / span;
    const position: IAutoMovieVector3 = {
      x: from.x + (to.x - from.x) * share,
      y: fall > 0
        ? from.y - (fall * first) / 2
        : to.y - (lift * (span - first)) / 2,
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
        root: AutoMovieCoreVector3.add(
          near.posture.root,
          AutoMovieCoreVector3.subtract(position, near.root.position),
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
  const keyedTracks: ReturnType<typeof tracks> = tracks(keyed, end);
  if (!keyedTracks.success) {
    // Only the arc's vertical rate is held against a stance: inside a flight
    // the parabola's keyed spans are monotone, and the horizontal junctions
    // are feasible by construction. A refused rate is a push or an absorption
    // the keyed root cannot run at the flight's launch or touchdown rate.
    const field: RegExpExecArray | null =
      /^keys\[(\d+)\]\.velocity/.exec(keyedTracks.errors[0]?.axis ?? "");
    const second: number | undefined =
      field === null ? undefined : keyed[placing[Number(field[1])]!]?.time;
    const flight: IFlight | undefined =
      second === undefined
        ? undefined
        : flights.find(
            (at: IFlight): boolean => at.start <= second && second <= at.end,
          );
    if (flight === undefined)
      return withContactWarnings(keyedTracks, { warnings });
    const landing: boolean = second === flight.end;
    return withContactWarnings(humanValidationFailure(context, [{
      kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
      reason: landing
        ? `the root's keyed absorption from the landing at ${flight.end} s cannot start at the flight's touchdown rate`
        : `the root's keyed push into the take-off at ${flight.start} s cannot end at the flight's launch rate`,
      fix: landing
        ? "key the root lower after the landing, by at least a third of the touchdown rate over that span, or shorten the flight"
        : "key the root lower before the take-off, by at least a third of the launch rate over that span, or shorten the flight",
    }], second), { warnings });
  }
  warnings.push(...(keyedTracks.warnings ?? []));
  function bearingKeys(
    contact: Pick<IHumanKeyedSupportContact, "start" | "end">,
  ): readonly IKey[] {
    return [...posed, ...sunk]
      .filter(({ time }: IKey): boolean => contact.start <= time && time <= contact.end)
      .sort((a: IKey, b: IKey): number => a.time - b.time);
  }
  // Between keys the root and the joints are interpolated, which would slide
  // a planted foot, and each key's fit places the foot only within its site
  // tolerance: each fixed foot support closes its leg on the ankle where its
  // first key set it down, so the foot stays still on its support throughout.
  const planted: IAutoMovieMotionHumanPreparedTrack[] = [];
  const hands: IAutoMovieMotionHumanPreparedTrack[] = [];
  const relativeTracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  function fittedKey(
    error: IAutoMovieMotionError,
    keys: readonly IKey[],
  ): IKey | undefined {
    const field: RegExpExecArray | null = /^keys\[(\d+)\]/.exec(error.axis);
    return field === null ? undefined : keys[Number(field[1])];
  }
  for (const contact of contacts) {
    if (!contact.fixed || contact.start === contact.end) continue;
    if ((contact.window.kind === "plant" || contact.window.kind === "pivot") &&
        (contact.window.part === "leftFoot" ||
          contact.window.part === "rightFoot")) {
      const side: AutoMovieHumanSide = contact.window.part === "leftFoot"
        ? "left"
        : "right";
      const goalAt: ReturnType<typeof prepareHumanLegGoalAt> = legGoals[side];
      const within: readonly IKey[] = bearingKeys(contact);
      // A named heel, ball or toe holds its own point while the foot turns over it.
      const plantedTrack: ReturnType<typeof prepareHumanLimbTrackResult> = !contact.wholeFoot
        ? prepareHumanKeyedSupportPivot(
            context,
            contact,
            within,
            (key: IKey) => resolve(key.posture).pose,
            frames,
          )
        : plantFoot();
      function plantFoot(): ReturnType<typeof prepareHumanLimbTrackResult> {
        const footIndex: number = AutoMovieCoreBoneIndex[`${side}Foot`];
        const hipIndex: number = AutoMovieCoreBoneIndex[`${side}UpperLeg`];
        const chainConstants = body.chains[`${side}Leg`];
        const maxReach: number =
          chainConstants === undefined
            ? Infinity
            : AutoMovieCoreVector3.length(chainConstants.lowerOffset) +
              AutoMovieCoreVector3.length(chainConstants.effectorOffset);
        const foot: IAutoMovieResolvedBone = frames(
          resolve(within[0]!.posture).pose,
        )[footIndex]!;
        return prepareHumanLimbTrackResult({
          body,
          limb: `${side}Leg`,
          start: contact.start,
          end: contact.end,
          command: "AutoMovieMotionHumanBase.support",
          ...(context.work === undefined ? {} : { work: context.work }),
          keys: within.map(({ time, type, posture }: IKey): IHumanLimbKey => {
            const pose = resolve(posture).pose;
            let point: IAutoMovieVector3 = foot.worldPosition;
            let rotation = foot.worldRotation;
            if (maxReach < Infinity) {
              const resolved: IAutoMovieResolvedBones = frames(pose);
              const hipPos: IAutoMovieVector3 = resolved[hipIndex]!.worldPosition;
              if (
                AutoMovieCoreVector3.distance(hipPos, point) > maxReach - 1e-4
              ) {
                const fitted: IAutoMovieResolvedBone = resolved[footIndex]!;
                if (
                  AutoMovieCoreVector3.distance(fitted.worldPosition, point) <=
                  AutoMovieCoreFilmTolerance.SITE
                ) {
                  point = fitted.worldPosition;
                  rotation = fitted.worldRotation;
                }
              }
            }
            return {
              type,
              time,
              goal: {
                ...goalAt(posture, point, rotation, true),
                rotation,
              },
              pose,
            };
          }),
        });
      }
      warnings.push(...(plantedTrack.warnings ?? []));
      if (plantedTrack.success) planted.push(plantedTrack.value);
      else for (const error of plantedTrack.errors) {
        // A leg that cannot bend to a bottom cannot absorb its flight.
        const bottom: IKey | undefined = fittedKey(error, within);
        const flight: IFlight | undefined = bottom === undefined
          ? undefined
          : beside.get(bottom);
        if (bottom === undefined || flight === undefined)
          errors.push(locateTrackFinding(error, bottom?.time ?? contact.start));
        else
          errors.push(...humanValidationFailure(context, [{
            ...error,
            axis: `flights[${flight.index}]`,
            value: [flight.start, flight.end],
            reason: `the ${side} leg cannot bend to the hips sunk to ${bottom.flown!.position.y.toFixed(3)} m at ${bottom.time} s, where the root absorbs the flight's landing or pushes into its take-off`,
            fix: "lengthen the floor beside the flight, or lower the flight",
          }], bottom.time, bottom.flown!.position).errors);
      }
    } else if (
      (contact.window.kind === "bear" || contact.window.kind === "grip") &&
      (contact.window.part === "leftHand" ||
        contact.window.part === "rightHand")
    ) {
      const within: readonly IKey[] = bearingKeys(contact);
      const heldTrack: ReturnType<typeof prepareHumanKeyedSupportHand> = prepareHumanKeyedSupportHand(
        context,
        contact,
        within,
        (key: IKey) => resolve(key.posture).pose,
        frames,
      );
      warnings.push(...(heldTrack.warnings ?? []));
      if (heldTrack.success) hands.push(heldTrack.value);
      else errors.push(...heldTrack.errors.map((
        error: IAutoMovieMotionError,
      ): IAutoMovieMotionError =>
        locateTrackFinding(error, fittedKey(error, within)?.time ?? contact.start)));
    }
  }
  for (const contact of selfContacts) {
    if (contact.start === contact.end) continue;
    const within: readonly IKey[] = bearingKeys(contact);
    const relativeTrack: ReturnType<typeof prepareHumanKeyedSelfSupportTrack> = prepareHumanKeyedSelfSupportTrack(
      context,
      contact,
      within,
      (key: IKey) => resolve(key.posture).pose,
      frames,
    );
    warnings.push(...(relativeTrack.warnings ?? []));
    if (relativeTrack.success) relativeTracks.push(relativeTrack.value);
    else {
      const axis: string = `selfContacts[${contact.index}].on`;
      errors.push(...relativeTrack.errors.map((error): IAutoMovieMotionError => ({
        ...locateTrackFinding(error, fittedKey(error, within)?.time ?? contact.start), axis, path: axis,
      })));
    }
  }
  const notes: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  return errors.length === 0
    ? {
        success: true,
        value: [...keyedTracks.value, ...planted, ...hands, ...relativeTracks],
        ...notes,
      }
    : { success: false, value: null, errors, ...notes };
  }

  function publish(
    tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  // The clock publishes the instants that time the keys.
  const events: IAutoMovieMotionEvent[] = contacts.flatMap((
    { index, start, end, entered }: IHumanKeyedSupportContact,
  ): IAutoMovieMotionEvent[] =>
    entered === true
      ? []
      : [
          { name: `support${index + 1}.start`, time: start },
          { name: `support${index + 1}.end`, time: end },
        ]);
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: prepareHumanPart({
      tracks,
      contacts: [
        ...contacts.flatMap((contact: IHumanKeyedSupportContact) =>
          splitSupportWindow(contact, end),
        ),
        ...selfContacts.flatMap(({ window }: IHumanKeyedSelfSupport) => window === undefined ? [] : [window]),
      ],
      bears: true,
      events,
      variations,
      ...(props.ends === undefined ? {} : { ends: { kind: props.ends } }),
    }),
  };
  }

  /** A bone's world attitude in a body standing at rest on a heading. */
  function uprightOf(
    bone: AutoMovieHumanoidBone,
    yaw: number,
  ): IAutoMovieQuaternion {
    return frames(
      resolve({
        root: preferred.root, yaw, pitch: 0, roll: 0, joints: {}, limbs: {},
      }).pose,
    )[AutoMovieCoreBoneIndex[bone]]!.worldRotation;
  }

  /** The stated shares must leave the weight that the other supports take. */
  function admitLoads(
    settled: readonly IGoal[],
    time: number,
  ): readonly IAutoMovieMotionError[] {
    const loaded: readonly IHumanKeyedSupportContact[] = settled
      .map(({ contact }: IGoal): IHumanKeyedSupportContact => contact)
      .filter((contact): boolean => loadedAt(contact, time));
    if (loaded.length === 0) return [];
    const sum: number = loaded.reduce(
      (total: number, { load }): number => total + load!.share, 0,
    );
    const whole: boolean = loaded.length === settled.length;
    if (whole ? Math.abs(sum - 1) <= 1e-9 : sum < 1) return [];
    return parameter(
      context,
      `contacts[${loaded[0]!.index}].load.share`,
      sum,
      whole
        ? "the stated shares leave a part of the weight on no support"
        : "the stated shares leave no weight for the supports that share the rest",
      "let the shares of every support add up to the whole weight",
      time,
    ).errors;
  }

  /** Bind the same support patches for the fit and its admission check. */
  function prepareBalancePoints(
    settled: readonly IGoal[],
    time: number,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
    const borne: readonly IGoal[] = settled.filter(({ contact }): boolean =>
      loadedAt(contact, time),
    );
    const free: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] =
      prepareSupportPoints(settled.filter((goal) => !borne.includes(goal)));
    if (borne.length === 0) return free;
    const loaded = borne.map((goal: IGoal) => ({
      share: goal.contact.load!.share,
      points: prepareSupportPoints([goal]),
      position: goal.frame.position,
    }));
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
      ...(spreadSupportLoad(
        free(bones),
        loaded.map(({ share, points, position }) => {
          // A hand that hangs or a wall that takes weight bears at its point.
          const patch: readonly IAutoMovieVector3[] = points(bones);
          return { share, points: patch.length === 0 ? [position] : patch };
        }),
      ) ?? []),
    ];
  }

  /** The patches of level supports, read on the posed body. */
  function prepareSupportPoints(
    settled: readonly IGoal[],
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3[] {
    const sides: AutoMovieHumanSide[] = [];
    const points: IAutoMovieVector3[] = [];
    const patches: Array<(
      bones: IAutoMovieResolvedBones,
    ) => readonly IAutoMovieVector3[]> = [];
    for (const goal of settled) {
      const { contact, frame } = goal;
      if (contact.window.kind === "grip") continue;
      if (AutoMovieCoreQuaternion.rotateVector(frame.rotation, UP).y <= 0)
        continue;
      if (contact.wholeFoot)
        sides.push(contact.window.part === "leftFoot" ? "left" : "right");
      else if (
        contact.window.part === "leftFoot" ||
        contact.window.part === "rightFoot"
      )
        points.push(frame.position);
      else patches.push(prepareBearing(goal));
    }
    return (bones: IAutoMovieResolvedBones): IAutoMovieVector3[] => [
      ...points,
      ...(sides.length === 0 ? [] : feet(bones).base(sides)),
      ...patches.flatMap((patch) => patch(bones)),
    ];
  }
}

/** Whether a contact carries its stated share at a second. */
function loadedAt(
  { load }: IHumanKeyedSupportContact,
  time: number,
): boolean {
  return load !== undefined && load.start <= time && time <= load.end;
}

/** The joints that close a leg on its foot. */
const LEG: Readonly<Record<AutoMovieHumanSide, ReadonlySet<string>>> = {
  left: new Set(["leftUpperLeg", "leftLowerLeg", "leftFoot"]),
  right: new Set(["rightUpperLeg", "rightLowerLeg", "rightFoot"]),
};

/** The axes of a contact frame. */
const AXES = ["x", "y", "z"] as const;

/** A foot on its way to the contact it lands on. */
interface ISwung extends IAutoMovieMotionHumanFoot.IPlacement {
  side: AutoMovieHumanSide;
  contact: IHumanKeyedSupportContact;
}

/** What breaks between two keys. */
interface IFault {
  /** Whether a part leaves its support; otherwise only the body's parts meet. */
  left: boolean;
  /** How deep each pair of parts may pass, as it does at either key. */
  allowed: ReadonlyMap<string, number>;
}
