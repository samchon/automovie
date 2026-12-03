import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import {
  prepareSupportHeldFrames,
  PREPARE_SUPPORT_HELD_FRAMES_LIMBS,
  type PrepareSupportHeldFramesSocket,
  type IPrepareSupportHeldFramesHeld,
  type IPrepareSupportHeldFramesHeldFrames,
} from "./prepareSupportHeldFrames";
import {
  prepareSupportHeldLegs,
  type IPrepareSupportHeldLegsReader,
} from "./prepareSupportHeldLegs";
import {
  prepareSupportLiftTrajectory,
  type IPrepareSupportLiftTrajectoryTrajectory,
} from "./prepareSupportLiftTrajectory";
import { prepareSupportPinFloor } from "./prepareSupportPinFloor";
import type { prepareSupportStationInterval } from "./prepareSupportStationInterval";
import { prepareSupportKeyBlended } from "./supportKey";
import {
  prepareSupportContactPoints,
  supportContactsByIdentity,
  type ISupportContactPlaced,
  type SupportContactPlace,
} from "./supportContact";
import { prepareHumanFloorRestHeight } from "../../posture/internal/prepareHumanFloorRestHeight";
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
 * Parameter socket: The sole socket each floor foot holds through its window
 * (`supportHeldSocket`); the lower of its heel and ball at the key before
 * when absent.
 * Parameter bind: The exact reader of a shared contact's named material, when
 * given.
 * Parameter floor: The unchanged body's prepared floor bound, shared by the plan.
 * Parameter station: The prepared projection onto retained fixed stations.
 * Returns: The interior writer between a key and the key after it, by the
 * entry-time contact lookup, which may observe an unsettled schedule.
 */
export function prepareSupportInterval(
  body: IAutoMovieMotionHumanBody,
  socket?: PrepareSupportHeldFramesSocket,
  bind?: PrepareSupportIntervalMaterial,
  floor: Floor = prepareHumanFloorRestHeight(body),
  station?: ReturnType<typeof prepareSupportStationInterval>,
): (a: IKey, b: IKey, place: SupportContactPlace) => ISupportInterval {
  const framesOf: ReturnType<typeof prepareSupportHeldFrames> =
    prepareSupportHeldFrames(body, socket);
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(body)();
  return (a, b, place) => {
    const blend: (w: number) => IAutoMovieMotionHumanPosture =
      prepareSupportKeyBlended(body, a.posture, b.posture);
    const arriving: ReturnType<typeof supportContactsByIdentity> =
      supportContactsByIdentity(b.contacts);
    const common: readonly ISupportContactPlaced[] = a.contacts.filter(
      ({ identity }: ISupportContactPlaced): boolean =>
        arriving[identity] !== undefined,
    );
    // The arm and leg endpoints have their own late IK. Give the root to
    // contacts such as a knee or a seat that cannot use that endpoint fit.
    const pin: ISupportContactPlaced | undefined =
      common.find(
        (contact: ISupportContactPlaced): boolean =>
          !contact.part.endsWith("Foot") && !contact.part.endsWith("Hand"),
      ) ?? common[0];
    const span: number = b.time - a.time;
    if (pin === undefined) {
      const write = (
        w: number,
        _t: number,
        projection?: IAutoMovieMotionHumanPosture.Projection,
      ): IAutoMovieMotionHumanPosture => {
        const shaped: IAutoMovieMotionHumanPosture = blend(w);
        return {
          ...shaped,
          root: {
            ...shaped.root,
            y: Math.max(
              shaped.root.y,
              floor(shaped, projection ?? body.projection),
            ),
          },
        };
      };
      return resting(a, b, write);
    }
    const aimed: Point = observedPoint(place, pin);
    const pinned: IPinned = preparePinned(
      body,
      { blend, floor, lower, bind, framesOf },
      a,
      b,
      pin,
      aimed,
      heldLimbs(common).map(
        (contact: ISupportContactPlaced): IPrepareSupportHeldFramesHeld => ({
          limb: PREPARE_SUPPORT_HELD_FRAMES_LIMBS[contact.limb]!,
          contact,
          at: contact === pin ? aimed : observedPoint(place, contact),
        }),
      ),
    );
    // The finest spacing of the lift trajectory's knots: the frame grid's share
    // of the interval's seconds.
    const lifts: IPrepareSupportLiftTrajectoryTrajectory | undefined =
      pinned.lift === undefined
        ? undefined
        : prepareSupportLiftTrajectory(
            HUMAN_ARM_TRAJECTORY_STEP /
              Math.max(span, HUMAN_ARM_TRAJECTORY_STEP),
            pinned.lift,
          );
    // Material travels on the action clock, not on the eased pose share.
    const ratioAt: (w: number, t: number) => number =
      !pinned.material || span <= 0
        ? (w: number): number => w
        : (_w: number, t: number): number => (t - a.time) / span;
    const write = (
      w: number,
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const bounded: IAutoMovieMotionHumanPosture = pinned.placed(
        w,
        t,
        projection ?? body.projection,
      );
      return lifts === undefined
        ? bounded
        : {
            ...bounded,
            root: {
              ...bounded.root,
              y: bounded.root.y + lifts.read(ratioAt(w, t)),
            },
          };
    };
    const observed = station === undefined || a.posture === b.posture
      ? write
      : station(a, b, common, place, write);
    return pinned.material ? { write: observed } : resting(a, b, observed);
  };
}

/*
 * A stationary key keeps the same planted goals through compositing: its one
 * posture is written once with each preparation.
 */
function resting(
  a: IKey,
  b: IKey,
  write: ISupportInterval["write"],
): ISupportInterval {
  if (a.posture !== b.posture) return { write };
  const stationary: IAutoMovieMotionHumanPosture = write(0, a.time);
  return { write: (): IAutoMovieMotionHumanPosture => stationary };
}

/*
 * A contact's entry-time place, copied out of the schedule that observed it.
 */
function observedPoint(
  place: SupportContactPlace,
  contact: ISupportContactPlaced,
): Point {
  const at: Point = place(contact);
  return at === null ? null : { x: at.x, y: at.y, z: at.z };
}

/*
 * The pin, retained-limb frames and lift of an interval with a pin: its bounded
 * posture at a share and, where it holds a leg, the exact lift at a ratio of the
 * interval.
 *
 * The bounded posture at a share is the blend, the pin carried from where the
 * key before achieved it to where the key after does (so the trajectory meets
 * each key's own posture at its ends), each held hand or foot where the keys
 * hold it, fitted by the limb's own chain, and the floor bound.
 */
function preparePinned(
  body: IAutoMovieMotionHumanBody,
  { blend, floor, lower, bind, framesOf }: IShared,
  a: IKey,
  b: IKey,
  pin: ISupportContactPlaced,
  aimed: Point,
  limbs: readonly IPrepareSupportHeldFramesHeld[],
): IPinned {
  const project: IAutoMovieMotionHumanPosture.Projection = body.projection;
  const point: ReturnType<typeof prepareSupportContactPoints> =
    prepareSupportContactPoints(body, [{ contact: pin, at: aimed }]);
  // The material each contact binds, the pin's first and then each held
  // limb's; each distinct one takes the slot of its first naming.
  const bound: readonly (PrepareSupportIntervalSite | undefined)[] = [
    bind?.(pin),
    ...limbs.map(
      ({
        contact,
      }: IPrepareSupportHeldFramesHeld): PrepareSupportIntervalSite | undefined =>
        bind?.(contact),
    ),
  ];
  const sites: PrepareSupportIntervalSite[] = [];
  const materials: readonly (IMaterial | undefined)[] = bound.map(
    (at: PrepareSupportIntervalSite | undefined): IMaterial | undefined => {
      if (at === undefined) return undefined;
      let index: number = 0;
      while (index < sites.length && sites[index] !== at) ++index;
      if (index === sites.length) sites.push(at);
      return { index, endpoints: [at(a.time), at(b.time)] };
    },
  );
  const sitesAt: (t: number) => readonly IAutoMovieRigidTransform[] =
    sites.length === 0
      ? (): readonly IAutoMovieRigidTransform[] => SUPPORT_NO_SITES
      : (t: number): readonly IAutoMovieRigidTransform[] =>
          sites.map((site) => site(t));
  const pinAt: IPoint = prepareRetainedPoint(
    [point(a.posture)[0]!, point(b.posture)[0]!],
    materials[0],
  );
  const pinFloor: (
    posture: IAutoMovieMotionHumanPosture,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => ISupportPinFloor = prepareSupportPinFloor(body, pin, aimed);
  const frames: readonly IPrepareSupportHeldFramesHeldFrames[] = framesOf(
    a.posture,
    b.posture,
    limbs,
  );
  const goals: readonly IHeldGoal[] = frames.map(
    (frame: IPrepareSupportHeldFramesHeldFrames, i: number): IHeldGoal => ({
      written: frame.limb.written,
      goal: prepareHeldGoal(frame, materials[i + 1]),
    }),
  );
  // The hand pin can carry the hip above a raised foot's reachable
  // height between keys. Retain the target and limit the hip first.
  const elevated: boolean = frames.some(
    ({ elevated, limb }: IPrepareSupportHeldFramesHeldFrames): boolean =>
      elevated && limb.foot,
  );
  const material: boolean = sites.length !== 0;
  const placed: IPinned["placed"] = (s, t, projection) => {
    const blended: IAutoMovieMotionHumanPosture = blend(s);
    const fused: ISupportPinFloor | undefined =
      projection === project ? pinFloor(blended, projection) : undefined;
    const now: IAutoMovieVector3 =
      fused === undefined ? point(blended)[0]! : fused.point;
    const here: readonly IAutoMovieRigidTransform[] = sitesAt(t);
    const at: IAutoMovieVector3 = pinAt(s, here);
    const moved: IAutoMovieMotionHumanPosture = {
      ...blended,
      root: {
        x: blended.root.x + at.x - now.x,
        y: blended.root.y + at.y - now.y,
        z: blended.root.z + at.z - now.z,
      },
      limbs: goals.reduce(
        (
          all: IAutoMovieMotionHumanPosture["limbs"],
          { written, goal }: IHeldGoal,
        ): IAutoMovieMotionHumanPosture["limbs"] =>
          written(all, goal(s, here)),
        { ...blended.limbs },
      ),
    };
    const reachable: IAutoMovieMotionHumanPosture = elevated
      ? lower(moved)
      : moved;
    const low: number =
      reachable === moved
        ? (fused?.floor ?? floor(moved, projection))
        : floor(reachable, projection);
    return {
      ...reachable,
      root: { ...reachable.root, y: Math.max(reachable.root.y, low) },
    };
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
  if (chains === null) return { placed, material, lift: undefined };
  // The keys' own held legs may rest within the fit's tolerance under the
  // floor; the bound is theirs carried between them, so the trajectory meets
  // each key as it is instead of lifting it at its instant.
  const reachFrom: number = Math.min(0, chains.lowest(a.posture));
  const reachTo: number = Math.min(0, chains.lowest(b.posture));
  // The held legs' fits at the interval's two ends, swept once each; every
  // fit between them continues the fit from their swivels carried by the
  // share (IAutoMovieSwivelNear), a refinement in place of a sweep.
  const between: (
    w: number,
  ) => IAutoMovieMotionHumanResolveHumanPosture.INear = chains.prepareBetween(
    chains.seeds(placed(0, a.time, project)),
    chains.seeds(placed(1, b.time, project)),
  );
  const span: number = b.time - a.time;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    placed,
    material,
    // The lift is planned once on the ratio and read by every sample
    // (`prepareSupportLiftTrajectory`): the held legs are fitted at its knots
    // alone, not at every displayed second. The exact lift is the held legs
    // fitted at the bounded root, continuing the ends' swivels carried by the
    // share, and the root raised by what they still sink, at most LIFTS times.
    lift: (ratio: number): number => {
      // Material travels on the action clock, not on the eased pose share.
      const s: number = material ? share(ratio) : ratio;
      const start: IAutoMovieMotionHumanPosture = placed(
        s,
        a.time + ratio * span,
        project,
      );
      const near: IAutoMovieMotionHumanResolveHumanPosture.INear = between(s);
      const allowed: number = reachFrom + (reachTo - reachFrom) * s;
      let lifted: IAutoMovieMotionHumanPosture = start;
      for (let pass: number = 0; pass < LIFTS; ++pass) {
        const low: number = chains.lowest(lifted, near);
        if (low >= allowed - SINK) break;
        lifted = {
          ...lifted,
          root: { ...lifted.root, y: lifted.root.y + allowed - low },
        };
      }
      return lifted.root.y - start.root.y;
    },
  };
}

/*
 * The material used by the support interval and its exact local placement.
 */

/*
 * The full named frame at an action second.
 */
export type PrepareSupportIntervalSite = (t: number) => IAutoMovieRigidTransform;

/*
 * Bind an explicit retained contact to its material frame.
 */
export type PrepareSupportIntervalMaterial = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => PrepareSupportIntervalSite | undefined;

/*
 * The hands and feet among the contacts both keys hold, one per limb in contact
 * order.
 */
function heldLimbs(
  contacts: readonly ISupportContactPlaced[],
): readonly ISupportContactPlaced[] {
  const ends: readonly ISupportContactPlaced[] = contacts.filter(
    ({ part }: ISupportContactPlaced): boolean =>
      part.endsWith("Hand") || part.endsWith("Foot"),
  );
  const firsts: (ISupportContactPlaced | undefined)[] = [];
  for (const contact of ends)
    if (firsts[contact.limb] === undefined) firsts[contact.limb] = contact;
  return ends.filter(
    (contact: ISupportContactPlaced): boolean =>
      firsts[contact.limb] === contact,
  );
}

/*
 * Carry a point pair in its named material when one was bound.
 */
function prepareRetainedPoint(
  points: readonly [IAutoMovieVector3, IAutoMovieVector3],
  material: IMaterial | undefined,
): IPoint {
  if (material === undefined)
    return AutoMovieEngineVector3.prepareLerp(points[0], points[1]);
  const { index } = material;
  const read: (frame: IAutoMovieRigidTransform, ratio: number) => IAutoMovieVector3 =
    prepareSupportIntervalMaterialPoint(material.endpoints, points);
  return (ratio, sites) => read(sites[index]!, ratio);
}

/*
 * Rotate a held joint about its retained contact and carry its bend pole.
 */
function prepareHeldGoal(
  frame: IPrepareSupportHeldFramesHeldFrames,
  material: IMaterial | undefined,
): IGoal {
  const { pivot, seed, reference }: IPrepareSupportHeldFramesHeldFrames = frame;
  const point: IPoint = prepareRetainedPoint(
    pivot?.at ?? frame.point,
    material,
  );
  const bend: IPoint = prepareRetainedPoint(frame.bend, material);
  const local: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      material === undefined
        ? frame.rotation[0]
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(material.endpoints[0].rotation),
            frame.rotation[0],
          ),
      material === undefined
        ? frame.rotation[1]
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(material.endpoints[1].rotation),
            frame.rotation[1],
          ),
    );
  const rotationAt: (
    ratio: number,
    sites: readonly IAutoMovieRigidTransform[],
  ) => IAutoMovieQuaternion =
    material === undefined
      ? local
      : (ratio, sites) =>
          AutoMovieEngineQuaternion.multiply(
            sites[material.index]!.rotation,
            local(ratio),
          );
  const upper: ReturnType<typeof prepareMix> = prepareMix(
    reference[0].upper,
    reference[1].upper,
  );
  const lower: ReturnType<typeof prepareMix> = prepareMix(
    reference[0].lower,
    reference[1].lower,
  );
  return (ratio, sites) => {
    const rotation: IAutoMovieQuaternion = rotationAt(ratio, sites);
    const at: IAutoMovieVector3 = point(ratio, sites);
    return {
      point:
        pivot === undefined
          ? at
          : AutoMovieEngineVector3.subtract(
              at,
              AutoMovieEngineQuaternion.rotateVector(rotation, pivot.local),
            ),
      rotation,
      bend: bend(ratio, sites),
      reference: { upper: upper(ratio), lower: lower(ratio) },
      // One trajectory of swivel from the key before to the key after; the held
      // datum is the goal's contact, so wherever the turn gives way to the
      // range at that swivel the end joint is re-aimed and the plant stays
      // where it holds (`IAutoMovieHumanLimbGoal.contact`).
      ...(seed === undefined ? {} : { seed: seed(ratio) }),
      ...(pivot === undefined ? {} : { contact: pivot.local }),
      planted: true,
    };
  };
}

/*
 * Two angle triples mixed at a ratio, each component linearly.
 */
function prepareMix(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): (w: number) => readonly [number, number, number] {
  const x: number = b[0] - a[0];
  const y: number = b[1] - a[1];
  const z: number = b[2] - a[2];
  return (w) => [a[0] + x * w, a[1] + y * w, a[2] + z * w];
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
  contacts: readonly ISupportContactPlaced[];

  /*
   * When the key is reached, seconds since the action's start.
   */
  time: number;
}

/* A contact's observed place, null for an unnamed floor place. */
type Point = IAutoMovieVector3 | null;

/*
 * The floor bound of a posture.
 */
type Floor = (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number;

/*
 * What the intervals of a plan share.
 */
interface IShared {
  /*
   * The joint blend between the interval's two keys.
   */
  blend: (w: number) => IAutoMovieMotionHumanPosture;

  /*
   * The floor bound.
   */
  floor: Floor;

  /*
   * A posture whose hip the raised feet's reach limits.
   */
  lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture;
  bind: PrepareSupportIntervalMaterial | undefined;
  framesOf: ReturnType<typeof prepareSupportHeldFrames>;
}

/*
 * An interval with a pin.
 */
interface IPinned {
  /*
   * The bounded posture at the interval's eased pose share and action second.
   */
  placed: (
    s: number,
    t: number,
    projection: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture;

  /*
   * Whether a moving material carries one of its contacts.
   */
  material: boolean;

  /*
   * The exact lift at a ratio of the interval; none without a held leg.
   */
  lift: ((ratio: number) => number) | undefined;
}

/*
 * A held limb's goal and its writing.
 */
interface IHeldGoal {
  written: IPrepareSupportHeldFramesHeld["limb"]["written"];
  goal: IGoal;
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
 * Read a prepared contact point from the current interval frames and ratio.
 */
type IPoint = (
  ratio: number,
  sites: readonly IAutoMovieRigidTransform[],
) => IAutoMovieVector3;

/*
 * Read a prepared held-limb goal from the same interval frames and ratio.
 */
type IGoal = (
  ratio: number,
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
): (frame: IAutoMovieRigidTransform, ratio: number) => IAutoMovieVector3 {
  function local(
    frame: IAutoMovieRigidTransform,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
      AutoMovieEngineVector3.subtract(point, frame.position),
    );
  }
  const between: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(
      local(endpoints[0], points[0]),
      local(endpoints[1], points[1]),
    );
  return (frame, ratio) =>
    AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, between(ratio)),
    );
}
