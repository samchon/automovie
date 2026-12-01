import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import { prepareSupportHeldFrames } from "./prepareSupportHeldFrames";
import { prepareSupportHeldLegs } from "./prepareSupportHeldLegs";
import { prepareSupportLiftTrajectory } from "./prepareSupportLiftTrajectory";
import { prepareSupportPinFloor } from "./prepareSupportPinFloor";
import { prepareSupportKeyBlended } from "./supportKey";
import { supportContactSame } from "./supportContact";
import { prepareSupportContactPoints } from "./supportContact";
import { humanFloorRestHeight } from "../../posture/internal/humanFloorRestHeight";
import type { PrepareSupportHeldFramesSocket } from "./prepareSupportHeldFrames";
import type { IPrepareSupportHeldFramesHeld } from "./prepareSupportHeldFrames";
import type { IPrepareSupportHeldFramesHeldFrames } from "./prepareSupportHeldFrames";
import type { IPrepareSupportHeldLegsReader } from "./prepareSupportHeldLegs";
import type { PrepareSupportLiftTrajectoryExact } from "./prepareSupportLiftTrajectory";
import type { IPrepareSupportLiftTrajectoryTrajectory } from "./prepareSupportLiftTrajectory";
import { SUPPORT_NO_SITES } from "./SUPPORT_NO_SITES";
import type { ISupportPinFloor } from "./ISupportPinFloor";
import type { ISupportInterval } from "./ISupportInterval";

/*
 * Prepare one support interval: the joint blend between its two keys, the root
 * translation that keeps its common knee or trunk contact, or the first common
 * hand or foot contact, on its achieved point, the floor bound, and an analytic
 * two-bone fit of every hand and foot both keys hold, so no held contact slides
 * while the body moves, each on the trajectory of swivel the two keys hold it at
 * (`prepareSupportHeldFrames`), so it meets each key as the key holds it.
 *
 * Every held hand or foot is posed after the joint blend, as an animation
 * pipeline's late contact pass is. Above the floor the same toe, palm or grip
 * datum used to solve the keys stays on the achieved contact while the wrist or
 * ankle turns. On the floor a foot rolls about the lower of its starting heel
 * and ball sockets and a hand keeps its wrist placement. The elbow or knee
 * bends toward the keys' own middle joints. The floor bound is checked after
 * limiting hip height to the reach of any elevated foot, then confirmed on the
 * held legs as their goals fit them, reading only their chains, and the root
 * lifted by what they still sink: with a foot planted, a hip the blend carries
 * lower folds the knee toward the floor. That lift is planned on the interval's
 * share at knots AutoKnots places, no finer than the frame grid, and read
 * between them (`prepareSupportLiftTrajectory`). A held knee or trunk contact has
 * no two-bone chain ending at it and stays held only through the root pin and
 * the floor bound.
 * Parameter body: The unchanged body.
 * Parameter a: The fixed key before the interval.
 * Parameter b: The fixed key after it.
 * Parameter place: The entry-time contact lookup, which may observe an unsettled
 * schedule.
 * Parameter socket: The sole socket each floor foot holds through its window
 * (`supportHeldSocket`); the lower of its heel and ball at the key before
 * when absent.
 * Parameter bind: The exact reader of a shared contact's named material, when
 * given.
 * Parameter floor: The unchanged body's prepared floor bound, shared by the plan.
 * Returns: The interior writer.
 */
export function prepareSupportInterval(
  body: IAutoMovieMotionHumanBody,
  a: IKey,
  b: IKey,
  place: (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieVector3 | null,
  socket?: PrepareSupportHeldFramesSocket,
  bind?: PrepareSupportIntervalMaterial,
  floor: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number = humanFloorRestHeight(body),
): ISupportInterval {
  const blend: (w: number) => IAutoMovieMotionHumanPosture =
    prepareSupportKeyBlended(body, a.posture, b.posture);
  const common: IAutoMovieMotionHumanSupport.IContact[] = a.contacts.filter(
    (p: IAutoMovieMotionHumanSupport.IContact): boolean =>
      b.contacts.some((q: IAutoMovieMotionHumanSupport.IContact): boolean =>
        supportContactSame(p, q),
      ),
  );
  // The arm and leg endpoints have their own late IK. Give the root to
  // contacts such as a knee or a seat that cannot use that endpoint fit.
  const pin: Pin =
    common.find(
      (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
        !contact.part.endsWith("Foot") && !contact.part.endsWith("Hand"),
    ) ?? common[0];
  const limbs: IPrepareSupportHeldFramesHeld[] = heldLimbs(common);
  // The finest spacing of the lift trajectory's knots: the frame grid's share
  // of the interval's seconds.
  const span: number = b.seconds - a.seconds;
  const least: number =
    HUMAN_ARM_TRAJECTORY_STEP /
    Math.max(span, HUMAN_ARM_TRAJECTORY_STEP);
  const posed: IPosed = { body, blend, floor };
  // A material binder can change the path between keys with equal targets.
  const targets: Targets | undefined =
    bind !== undefined || pin === undefined
      ? undefined
      : [
          observedPoint(place, pin),
          ...limbs.map(
            (limb: IPrepareSupportHeldFramesHeld): Point =>
              observedPoint(place, limb.contact),
          ),
        ];
  const prepared: IPrepared =
    pin === undefined
      ? {}
      : pinnedInterval({
          body,
          a,
          b,
          place,
          socket,
          bind,
          pin,
          limbs,
          span,
          least,
          posed,
          targets,
        });
  // A stationary key keeps the same planted goals through compositing: its
  // one posture is written once with each preparation.
  const stationary: IAutoMovieMotionHumanPosture | undefined =
    a.posture === b.posture && (prepared.pinned?.sites.length ?? 0) === 0
      ? writtenInterval({ posed, a, span, prepared, w: 0, seconds: a.seconds })
      : undefined;
  return {
    write: (
      w: number,
      seconds: number,
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture =>
      stationary ??
      writtenInterval({
        posed,
        a,
        span,
        prepared,
        w,
        seconds,
        resolution,
        projection,
      }),
  };
}

/*
 * A contact's entry-time place, copied out of the schedule that observed it.
 */
function observedPoint(
  place: (contact: IAutoMovieMotionHumanSupport.IContact) => Point,
  contact: IAutoMovieMotionHumanSupport.IContact,
): Point {
  const at: Point = place(contact);
  return at === null ? null : { x: at.x, y: at.y, z: at.z };
}

/*
 * The pin, retained-limb frames and lift of an interval with a pin, prepared
 * from one set of observations, or from the entry-time lookup when none were
 * taken.
 */
function pinnedInterval(input: IPinnedIntervalInput): IPrepared {
  const { body, a, b, place, pin, limbs, posed, targets } = input;
  const read: IAutoMoviePoseResolution.Getter = prepareHumanPoseResolution();
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const aimed: Point =
    targets === undefined ? observedPoint(place, pin) : targets[0];
  const point: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieVector3[] = prepareSupportContactPoints(body, [
    { contact: pin, at: aimed },
  ]);
  // The material each contact binds, the pin's first and then each held
  // limb's; each distinct one takes the slot of its first naming.
  const bound: (PrepareSupportIntervalSite | undefined)[] = [
    input.bind?.(pin),
    ...limbs.map(
      (
        limb: IPrepareSupportHeldFramesHeld,
      ): PrepareSupportIntervalSite | undefined => input.bind?.(limb.contact),
    ),
  ];
  const sites: PrepareSupportIntervalSite[] = [];
  for (const at of bound)
    if (at !== undefined && !sites.includes(at)) sites.push(at);
  const materials: IMaterial[] = sites.map(
    (at: PrepareSupportIntervalSite, index: number): IMaterial => ({
      index,
      endpoints: [at(a.seconds), at(b.seconds)],
    }),
  );
  function material(
    at: PrepareSupportIntervalSite | undefined,
  ): IMaterial | undefined {
    return at === undefined ? undefined : materials[sites.indexOf(at)];
  }
  const fixed: IPrepareSupportIntervalFixed = {
    point: retainedPoint(
      [
        point(a.posture, read, project)[0]!,
        point(b.posture, read, project)[0]!,
      ],
      material(bound[0]),
    ),
    pinFloor: prepareSupportPinFloor(body, pin, aimed),
    originalPoint: point,
  };
  const frames: IPrepareSupportHeldFramesHeldFrames[] =
    prepareSupportHeldFrames(
      body,
      a.posture,
      b.posture,
      limbs,
      targets === undefined
        ? place
        : (
            _contact: IAutoMovieMotionHumanSupport.IContact,
            index: number,
          ): Point => targets[index + 1]!,
      read,
      project,
      input.socket,
    );
  const pinned: IPinned = {
    fixed,
    goals: frames.map((frame, i): IPinned["goals"][number] => [
      frame.limb,
      heldGoal(frame, material(bound[i + 1])),
    ]),
    sites,
    elevatedFoot: frames.some(
      (frame: IPrepareSupportHeldFramesHeldFrames): boolean =>
        frame.elevated && frame.limb.endsWith("Leg"),
    ),
  };
  // The floor bound reads the blend, but a held leg is shown as its goal
  // fits it: with its foot planted, a lower hip folds the knee toward the
  // floor and can carry the shin through it. Only the held legs' own
  // chains are read, at the bounded root and again after each lift, until
  // their lowest collider is clear (raising the hip with the foot planted
  // raises the knee, so the reading only rises with the root).
  const chains: IPrepareSupportHeldLegsReader | null = prepareSupportHeldLegs(
    body,
    frames,
  );
  if (chains === null) return { pinned };
  // The keys' own held legs may rest within the fit's tolerance under the
  // floor; the bound is theirs carried between them, so the trajectory meets
  // each key as it is instead of lifting it at its instant.
  const reach: readonly [number, number] = [
    Math.min(0, chains.lowest(a.posture, read, project)),
    Math.min(0, chains.lowest(b.posture, read, project)),
  ];
  // The held legs' fits at the interval's two ends, swept once each; every
  // fit between them continues the fit from their swivels carried by the
  // share (IAutoMovieSwivelNear), a refinement in place of a sweep.
  const swivels: readonly [
    IAutoMovieMotionHumanResolveHumanPosture.INear,
    IAutoMovieMotionHumanResolveHumanPosture.INear,
  ] = [
    chains.seeds(
      placed(posed, pinned, 0, a.seconds, read, project),
      read,
      project,
    ),
    chains.seeds(
      placed(posed, pinned, 1, b.seconds, read, project),
      read,
      project,
    ),
  ];
  // The lift is planned once on the share and read by every sample
  // (`prepareSupportLiftTrajectory`): the held legs are fitted at its knots
  // alone, not at every displayed second.
  return {
    pinned,
    lifts: prepareSupportLiftTrajectory(
      input.least,
      (share: number): number =>
        liftedRoot({
          posed,
          pinned,
          chains,
          reach,
          swivels,
          share,
          seconds: a.seconds + share * input.span,
          read,
          project,
        }),
    ),
  };
}

/*
 * The exact lift at a share: the held legs fitted at the bounded root,
 * continuing the ends' swivels carried by the share, and the root raised by
 * what they still sink, at most LIFTS times.
 */
function liftedRoot(input: ILiftedRootInput): number {
  const { pinned, chains, reach, swivels, read, project } = input;
  // Material travels on the action clock, not on the eased pose share.
  const s: number =
    pinned.sites.length === 0
      ? input.share
      : AutoMovieEngineMotionSampling.minimumJerkShare(input.share);
  const start: IAutoMovieMotionHumanPosture = placed(
    input.posed,
    pinned,
    s,
    input.seconds,
    read,
    project,
  );
  const near: IAutoMovieMotionHumanResolveHumanPosture.INear = chains.between(
    swivels[0],
    swivels[1],
    s,
  );
  const allowed: number = reach[0] + (reach[1] - reach[0]) * s;
  let lifted: IAutoMovieMotionHumanPosture = start;
  for (let pass: number = 0; pass < LIFTS; ++pass) {
    const low: number = chains.lowest(lifted, read, project, near);
    if (low >= allowed - SINK) break;
    lifted = {
      ...lifted,
      root: { ...lifted.root, y: lifted.root.y + allowed - low },
    };
  }
  return lifted.root.y - start.root.y;
}

/*
 * The interval's posture at an interior progress and action second: the
 * floor-bounded blend without a pin, else the bounded posture raised by the
 * planned lift.
 */
function writtenInterval(
  input: IWrittenIntervalInput,
): IAutoMovieMotionHumanPosture {
  const { posed, prepared, w, seconds } = input;
  const read: IAutoMoviePoseResolution.Getter = prepareHumanPoseResolution(
    input.resolution,
  );
  const project: IAutoMovieMotionHumanPosture.Projection =
    input.projection ?? posed.body.projection;
  if (prepared.pinned === undefined) {
    const shaped: IAutoMovieMotionHumanPosture = posed.blend(w);
    return {
      ...shaped,
      root: {
        ...shaped.root,
        y: Math.max(shaped.root.y, posed.floor(shaped, read, project)),
      },
    };
  }
  const bounded: IAutoMovieMotionHumanPosture = placed(
    posed,
    prepared.pinned,
    w,
    seconds,
    read,
    project,
  );
  return prepared.lifts === undefined
    ? bounded
    : {
        ...bounded,
        root: {
          ...bounded.root,
          y:
            bounded.root.y +
            prepared.lifts.read(
              prepared.pinned.sites.length === 0 || input.span <= 0
                ? w
                : (seconds - input.a.seconds) / input.span,
            ),
        },
      };
}

/*
 * The material used by the support interval and its exact local placement.
 */

/*
 * The full named frame at an action second.
 */
export type PrepareSupportIntervalSite = (seconds: number) => IAutoMovieRigidTransform;

/*
 * Bind an explicit retained contact to its material frame.
 */
export type PrepareSupportIntervalMaterial = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => PrepareSupportIntervalSite | undefined;

/*
 * The bounded posture at a share: the blend, the pin carried from where the key
 * before achieved it to where the key after does (so the trajectory meets each
 * key's own posture at its ends), each held hand or foot where the keys hold
 * it, fitted by the limb's own chain, and the floor bound.
 * Parameter posed: The interval's body, blend, pin and floor bound.
 * Parameter pinned: The prepared pin points and held frames.
 * Parameter s: The interval's eased pose share.
 * Parameter seconds: The local action second for the retained material.
 * Parameter read: The FK reader.
 * Parameter project: The ROM projection.
 * Returns: The bounded posture.
 */
function placed(
  posed: IPosed,
  pinned: IPinned,
  s: number,
  seconds: number,
  read: IAutoMoviePoseResolution.Getter,
  project: IAutoMovieMotionHumanPosture.Projection,
): IAutoMovieMotionHumanPosture {
  const blended: IAutoMovieMotionHumanPosture = posed.blend(s);
  const fused: ISupportPinFloor | undefined =
    project === posed.body.projection
      ? pinned.fixed.pinFloor(blended, read, project)
      : undefined;
  const now: IAutoMovieVector3 =
    fused === undefined
      ? pinned.fixed.originalPoint(blended, read, project)[0]!
      : fused.point;
  const sites: readonly IAutoMovieRigidTransform[] =
    pinned.sites.length === 0
      ? SUPPORT_NO_SITES
      : pinned.sites.map((site) => site(seconds));
  const at: IAutoMovieVector3 = pinned.fixed.point(s, sites);
  const goals: IAutoMovieMotionHumanPosture["limbs"] = { ...blended.limbs };
  for (const [limb, goal] of pinned.goals) goals[limb] = goal(s, sites);
  const moved: IAutoMovieMotionHumanPosture = {
    ...blended,
    root: {
      x: blended.root.x + at.x - now.x,
      y: blended.root.y + at.y - now.y,
      z: blended.root.z + at.z - now.z,
    },
    limbs: goals,
  };
  // The hand pin can carry the hip above a raised foot's reachable
  // height between keys. Retain the target and limit the hip first.
  const reachable: IAutoMovieMotionHumanPosture = pinned.elevatedFoot
    ? lowerHumanPosture(posed.body, moved, undefined, read)
    : moved;
  const low: number =
    reachable === moved
      ? (fused?.floor ?? posed.floor(moved, read, project))
      : posed.floor(reachable, read, project);
  return {
    ...reachable,
    root: { ...reachable.root, y: Math.max(reachable.root.y, low) },
  };
}

/*
 * The hands and feet among the contacts both keys hold, one per limb in contact
 * order.
 */
function heldLimbs(
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
): IPrepareSupportHeldFramesHeld[] {
  const out: IPrepareSupportHeldFramesHeld[] = [];
  for (const contact of contacts) {
    const side: AutoMovieHumanSide = contact.part.startsWith("left")
      ? "left"
      : "right";
    const held: IPrepareSupportHeldFramesHeld | undefined =
      contact.part.endsWith("Hand")
        ? {
            limb: `${side}Arm`,
            end: `${side}Hand`,
            middle: `${side}LowerArm`,
            contact,
          }
        : contact.part.endsWith("Foot")
          ? {
              limb: `${side}Leg`,
              end: `${side}Foot`,
              middle: `${side}LowerLeg`,
              contact,
            }
          : undefined;
    if (
      held !== undefined &&
      !out.some(
        (h: IPrepareSupportHeldFramesHeld): boolean => h.limb === held.limb,
      )
    )
      out.push(held);
  }
  return out;
}

/*
 * Carry a point pair in its named material when one was bound.
 */
function retainedPoint(
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
  material: IMaterial | undefined,
): IPoint {
  if (material === undefined)
    return (share) => AutoMovieEngineVector3.lerp(...points, share);
  const read: (frame: IAutoMovieRigidTransform, share: number) => IAutoMovieVector3 =
    prepareSupportIntervalMaterialPoint(material.endpoints, points);
  return (share, sites) => read(sites[material.index]!, share);
}

/*
 * Rotate a held joint about its retained contact and carry its bend pole.
 */
function heldGoal(
  frame: IPrepareSupportHeldFramesHeldFrames,
  material: IMaterial | undefined,
): IGoal {
  const point: IPoint = retainedPoint(frame.pivot?.at ?? frame.point, material);
  const bend: IPoint = retainedPoint(frame.bend, material);
  const start: IAutoMovieQuaternion =
    material === undefined
      ? frame.rotation[0]
      : AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(material.endpoints[0].rotation),
          frame.rotation[0],
        );
  const end: IAutoMovieQuaternion =
    material === undefined
      ? frame.rotation[1]
      : AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(material.endpoints[1].rotation),
          frame.rotation[1],
        );
  return (share, sites) => {
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
      start,
      end,
      share,
    );
    const rotation: IAutoMovieQuaternion =
      material === undefined
        ? local
        : AutoMovieEngineQuaternion.multiply(
            sites[material.index]!.rotation,
            local,
          );
    const at: IAutoMovieVector3 = point(share, sites);
    return {
      point:
        frame.pivot === undefined
          ? at
          : AutoMovieEngineVector3.subtract(
              at,
              AutoMovieEngineQuaternion.rotateVector(
                rotation,
                frame.pivot.local,
              ),
            ),
      rotation,
      bend: bend(share, sites),
      reference: {
        upper: mix(frame.reference[0].upper, frame.reference[1].upper, share),
        lower: mix(frame.reference[0].lower, frame.reference[1].lower, share),
      },
      // One trajectory of swivel from the key before to the key after; the held
      // datum is the goal's contact, so wherever the turn gives way to the
      // range at that swivel the end joint is re-aimed and the plant stays
      // where it holds (`IAutoMovieHumanLimbGoal.contact`).
      ...(frame.seed === undefined ? {} : { seed: frame.seed(share) }),
      ...(frame.pivot === undefined ? {} : { contact: frame.pivot.local }),
      planted: true,
    };
  };
}

/*
 * Two angle triples mixed at a share, each component linearly.
 */
function mix(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  w: number,
): readonly [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * w,
    a[1] + (b[1] - a[1]) * w,
    a[2] + (b[2] - a[2]) * w,
  ];
}

/*
 * The root lifts at most that clear the held legs of the floor: each removes
 * what the last left sinking, the refit after a lift raising the knee by no
 * more than the lift (provisional).
 */
const LIFTS: number = 4;

/*
 * How far under the floor a held leg may read before the root is lifted,
 * metres: a micrometre, far under the floor audit's 5 mm (provisional).
 */
const SINK: number = 1e-6;

/*
 * A support key's immutable authored posture and contact order.
 */
interface IKey {
  /*
   * The key's joint-space posture, world metres and clinical degrees.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The ordered contacts that choose the interval's first common pin.
   */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * When the key is reached, seconds since the action's start.
   */
  seconds: number;
}


/*
 * A contact the root can keep through an interval.
 */
type Pin = IAutoMovieMotionHumanSupport.IContact | undefined;

/* The pin's observation followed by the retained limbs' observations. */
type Point = IAutoMovieVector3 | null;
type Targets = readonly [Point, ...Point[]];

/*
 * What a share's bounded posture reads of its interval.
 */
interface IPosed {
  /*
   * The unchanged body.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The joint blend between the two keys.
   */
  blend: (w: number) => IAutoMovieMotionHumanPosture;

  /*
   * The floor bound.
   */
  floor: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number;
}

/*
 * The pin's prepared points and the held limbs' frames.
 */
interface IPinned {
  /*
   * The pin's achieved points at the two keys and its readers.
   */
  fixed: IPrepareSupportIntervalFixed;

  /*
   * The held hands' and feet's prepared goal writers.
   */
  goals: readonly (readonly [IPrepareSupportHeldFramesHeld["limb"], IGoal])[];

  /*
   * Each distinct retained material frame, in its prepared slot.
   */
  sites: readonly PrepareSupportIntervalSite[];

  /*
   * Whether a held foot stands raised above the floor.
   */
  elevatedFoot: boolean;
}

/*
 * An interval's target-dependent constants, prepared with its observations.
 */
interface IPrepared {
  /*
   * The pin's points and held frames; none without a pin.
   */
  pinned?: IPinned;

  /*
   * The held legs' lift trajectory; none without a held leg.
   */
  lifts?: IPrepareSupportLiftTrajectoryTrajectory;
}

interface IPrepareSupportIntervalFixed {
  point: IPoint;
  originalPoint: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieVector3[];
  pinFloor: (
    posture: IAutoMovieMotionHumanPosture,
    resolution: IAutoMoviePoseResolution.Getter,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => ISupportPinFloor;
}

/*
 * The site slot and its world frames at the solved keys.
 */
interface IMaterial {
  /*
   * The index of the material frame in one interval evaluation.
   */
  index: number;

  /*
   * The material's frame at the departing and arriving keys.
   */
  endpoints: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];
}

/*
 * Read a prepared contact point from the current interval frames and share.
 */
type IPoint = (
  share: number,
  sites: readonly IAutoMovieRigidTransform[],
) => IAutoMovieVector3;

/*
 * Read a prepared held-limb goal from the same interval frames and share.
 */
type IGoal = (
  share: number,
  sites: readonly IAutoMovieRigidTransform[],
) => IAutoMovieHumanLimbGoal;

/*
 * Carry two achieved endpoint points in their common material frame. Their
 * residual at each solved key stays the same, while the material carries the
 * interval point through its actual intermediate translations and turns.
 * Parameter endpoints: The material's world frames at the two solved keys.
 * Parameter points: The achieved world points at those same keys.
 * Returns: The carried point at a full material frame and eased pose share.
 */
export function prepareSupportIntervalMaterialPoint(
  endpoints: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform],
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
): (frame: IAutoMovieRigidTransform, share: number) => IAutoMovieVector3 {
  function local(
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  }
  const start: IAutoMovieVector3 = local(endpoints[0], points[0]);
  const end: IAutoMovieVector3 = local(endpoints[1], points[1]);
  return (frame, share) =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        AutoMovieEngineVector3.lerp(start, end, share),
      ),
    );
}

/*
 * What an interval with a pin prepares its pin, frames and lift from.
 */
interface IPinnedIntervalInput {
  body: IAutoMovieMotionHumanBody;
  a: IKey;
  b: IKey;
  place: (
    contact: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieVector3 | null;
  socket?: PrepareSupportHeldFramesSocket;
  bind?: PrepareSupportIntervalMaterial;
  pin: IAutoMovieMotionHumanSupport.IContact;
  limbs: readonly IPrepareSupportHeldFramesHeld[];

  /*
   * The interval's seconds.
   */
  span: number;

  /*
   * The finest share between two of the lift's knots.
   */
  least: number;
  posed: IPosed;

  /*
   * The pin's and held limbs' observed places; none to read the entry-time
   * lookup.
   */
  targets: Targets | undefined;
}

/*
 * What the exact lift at a share reads.
 */
interface ILiftedRootInput {
  posed: IPosed;
  pinned: IPinned;
  chains: IPrepareSupportHeldLegsReader;

  /*
   * The held legs' allowed sink at the two keys, metres.
   */
  reach: readonly [number, number];
  swivels: readonly [
    IAutoMovieMotionHumanResolveHumanPosture.INear,
    IAutoMovieMotionHumanResolveHumanPosture.INear,
  ];

  /*
   * The interval's share on the action clock.
   */
  share: number;

  /*
   * The action second at that share.
   */
  seconds: number;
  read: IAutoMoviePoseResolution.Getter;
  project: IAutoMovieMotionHumanPosture.Projection;
}

/*
 * What the interval's posture at a progress and second reads.
 */
interface IWrittenIntervalInput {
  posed: IPosed;

  /*
   * The key before the interval.
   */
  a: IKey;

  /*
   * The interval's seconds.
   */
  span: number;
  prepared: IPrepared;

  /*
   * The interior progress.
   */
  w: number;

  /*
   * The action second.
   */
  seconds: number;
  resolution?: IAutoMoviePoseResolution.ISource;
  projection?: IAutoMovieMotionHumanPosture.Projection;
}
