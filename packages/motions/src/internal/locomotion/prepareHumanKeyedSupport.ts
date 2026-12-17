import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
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
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../body-kinematics/turnHumanPosture";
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
import { prepareGripTransfer } from "./prepareGripTransfer";
import { prepareHumanKeyedSelfSupport } from "./prepareHumanKeyedSelfSupport";
import { prepareHumanKeyedSelfSupportSeed } from "./prepareHumanKeyedSelfSupportSeed";
import { prepareHumanKeyedSelfSupportTrack } from "./prepareHumanKeyedSelfSupportTrack";
import { prepareHumanKeyedSupportBearing } from "./prepareHumanKeyedSupportBearing";
import { prepareHumanKeyedSupportContact } from "./prepareHumanKeyedSupportContact";
import { prepareHumanKeyedSupportContactParameter as parameter } from "./prepareHumanKeyedSupportContactParameter";
import { prepareHumanKeyedSupportFlights as prepareFlights } from "./prepareHumanKeyedSupportFlights";
import { prepareHumanKeyedSupportHand } from "./prepareHumanKeyedSupportHand";
import { prepareHumanKeyedSupportPivot } from "./prepareHumanKeyedSupportPivot";
import { prepareHumanKeyedSupportRegistration } from "./prepareHumanKeyedSupportRegistration";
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
    // The posture stands only if it answered to settled places alone.
    if (bearing(time).every(({ unplaced }): boolean => unplaced === undefined))
      fits.set(time, fitted);
    else fits.delete(time);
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
  for (const time of times) {
    const fitted: IKey | undefined = fits.get(time) ?? fitAt(time);
    if (fitted === undefined) continue;
    fits.set(time, fitted);
    posed.push(fitted);
  }
  if (errors.length !== 0)
    return withContactWarnings({ success: false, value: null, errors }, { warnings });

  if (props.balance === "free" && selfContacts.length === 0 && flights.length === 0 &&
    contacts.some((c: IHumanKeyedSupportContact): boolean => c.gripSocket === true)) {
    const transfer: ReturnType<typeof prepareGripTransfer> =
      prepareGripTransfer(body, contacts, resolve, frames, register, fit);
    for (let i: number = posed.length - 1; i > 0; --i) {
      const more: IKey[] = transfer(posed[i - 1]!, posed[i]!);
      if (more.length > 0) posed.splice(i, 0, ...more);
    }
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
    const lifted: readonly IGoal[] = swings.filter(
      (swing: ISwing): boolean => swing.time === time,
    );
    const stop: boolean = (stated?.time === time ? stated.stop : undefined) ??
      boundaries.has(time);
    const type: IKey["type"] = stop ? "stop" : "pass";
    // A contact and its release often name the very same stationary pose.
    // Check the actual active objects after reading their diagnostics.
    const fixed: boolean = !aloft && relative.length === 0 && lifted.length === 0 &&
      angles === undefined && aimed === undefined && active.every((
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
    const goals: readonly IGoal[] = [...settled, ...lifted];
    const targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...goals.map((
        { contact, frame }: IGoal,
        i: number,
      ): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
        const rockerFoot: boolean =
          (contact.window.part === "leftFoot" || contact.window.part === "rightFoot") &&
          (contact.window.socket === "heel" || contact.window.socket === "ball");
        const { unplaced } = contact;
        return {
          bone: contact.frame.bone,
          point: contact.frame.point,
          goal: ZERO,
          frame:
            i < settled.length && unplaced !== undefined
              ? faceSupportContact(contact, frame, preferred.yaw)
              : frame,
          ...(i < settled.length && unplaced !== undefined
            ? {
                axes: AXES.filter(
                  (name): boolean =>
                    name === "y" || !unplaced.free.includes(name),
                ),
              }
            : {}),
          // A whole-foot plant, toe pad or region holds its surface normal
          // against the support; a named heel or ball rocker contact lets the
          // foot pitch about that point (long-sit heels, burpee crouch balls).
          ...(i < settled.length && contact.window.kind !== "pivot" && !rockerFoot
            ? { normal: { local: contact.frame.normal, world: INWARD } }
            : {}),
        };
      }),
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
    const root: IKey["root"] = turnHumanPosture(result.posture);
    if (fixed) {
      const bucket: IHumanFixedSupportKey[] = fixedByShape.get(shape) ?? [];
      bucket.push({
        shape,
        contacts: active,
        posture: result.posture,
        root,
      });
      fixedByShape.set(shape, bucket);
    }
    return {
      success: true,
      value: {
        time,
        type,
        posture: result.posture,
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
      const plantedTrack: ReturnType<typeof prepareHumanLimbTrackResult> = contact.window.kind === "pivot"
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
  if (errors.length !== 0)
    return { success: false, value: null, errors, ...notes };
  return {
    success: true,
    ...notes,
    value: prepareHumanPart({
      tracks: [...keyedTracks.value, ...planted, ...hands, ...relativeTracks],
      contacts: [
        ...contacts.flatMap((contact: IHumanKeyedSupportContact) =>
          splitSupportWindow(contact, end),
        ),
        ...selfContacts.flatMap(({ window }: IHumanKeyedSelfSupport) => window === undefined ? [] : [window]),
      ],
      events,
      variations,
      ...(props.ends === undefined ? {} : { ends: { kind: props.ends } }),
    }),
  };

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

/** The axes of a contact frame. */
const AXES = ["x", "y", "z"] as const;
