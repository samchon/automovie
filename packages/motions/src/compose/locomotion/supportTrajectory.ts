import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportFootTrajectory } from "./prepareSupportFootTrajectory";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { supportContactSame } from "./supportContact";
import type { SupportWindowsObserve } from "./supportWindows";
import type { PrepareSupportIntervalMaterial } from "./prepareSupportInterval";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * The fixed-geometry requirements a staged route hands the support law: world
 * waypoints a stepping foot passes over an edge, the contacts whose foot bears
 * flat with a level heel, and a reader of each published window. The support
 * law (`support.plan`) owns the keys and the clock; this module owns only the
 * goals and writers those requirements add.
 */

/*
 * The requirements of one staged route; each is optional.
 */
export interface ISupportTrajectoryTrajectory {
  /*
   * Ordered world points, metres, the toe joint of a foot stepping from
   * `previous` to `next` passes over; the ordinary mid-step swing when
   * undefined or empty.
   */
  via?(
    previous: IAutoMovieMotionHumanSupport.IContact,
    next: IAutoMovieMotionHumanSupport.IContact,
  ): readonly IAutoMovieVector3[] | undefined;

  /*
   * Whether a foot bearing on this contact keeps its sole flat with the heel
   * level.
   */
  level?(contact: IAutoMovieMotionHumanSupport.IContact): boolean;

  /*
   * Told of each published contact window with the contact that opened it.
   */
  observe?: SupportWindowsObserve;

  /*
   * The named material frame a staged route keeps through an interval.
   * Omission keeps the solved world endpoint motion.
   */
  material?: PrepareSupportIntervalMaterial;
}

/*
 * A contact's place: a world point in metres, or null for an unnamed floor
 * place.
 */
export type SupportTrajectoryPlace = (
  contact: IAutoMovieMotionHumanSupport.IContact,
) => IAutoMovieVector3 | null;

/*
 * A writer of one foot onto its trajectory at a share in [0, 1] of the interval.
 */
export type SupportTrajectoryWrite = (
  posture: IAutoMovieMotionHumanPosture,
  share: number,
) => IAutoMovieMotionHumanPosture;

/*
 * One stepping limb's move with the waypoints its trajectory gives.
 */
export interface ISupportTrajectoryCrossing {
  /*
   * The contact the limb steps to.
   */
  contact: IAutoMovieMotionHumanSupport.IContact;

  /*
   * The contact it leaves.
   */
  previous: IAutoMovieMotionHumanSupport.IContact;

  /*
   * World points, metres, its toe joint passes over in order; empty for the
   * ordinary swing.
   */
  waypoints: readonly IAutoMovieVector3[];
}

/*
 * One stepping foot's straight stretch between two trajectory points.
 */
export interface ISupportTrajectoryLeg {
  /*
   * The stepping foot.
   */
  side: AutoMovieHumanSide;

  /*
   * The heading the foot keeps, degrees.
   */
  yaw: number;

  /*
   * The toe joint's start, world metres.
   */
  from: IAutoMovieVector3;

  /*
   * The toe joint's end, world metres.
   */
  to: IAutoMovieVector3;
}

/*
 * A solved key as the level bearings read it.
 */
export interface ISupportTrajectoryKey {
  /*
   * The key posture, whose yaw orders the flat foot.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * The contacts it rests on.
   */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * Where those contacts are.
   */
  place: SupportTrajectoryPlace;
}

/*
 * The flat-foot writers of each key, and of each interval the bearing spans.
 */
export interface ISupportTrajectoryBearings {
  /*
   * Writers for the contacts level at each key, by key index.
   */
  keys: readonly (readonly SupportTrajectoryWrite[])[];

  /*
   * Writers for the level contacts held through each interval, by its first
   * key's index.
   */
  intervals: readonly (readonly SupportTrajectoryWrite[])[];
}

/*
 * A level contact and the heading its foot holds there, degrees.
 */
interface IHeldHeading {
  /*
   * The bearing contact.
   */
  contact: IAutoMovieMotionHumanSupport.IContact;

  /*
   * The foot's heading on it, degrees.
   */
  heading: number;
}

/*
 * A level contact and its flat-foot writer.
 */
interface IPlacedBearing {
  /*
   * The bearing contact.
   */
  contact: IAutoMovieMotionHumanSupport.IContact;

  /*
   * Its writer.
   */
  write: SupportTrajectoryWrite;
}

/*
 * The side of a foot contact.
 */
function side(
  contact: IAutoMovieMotionHumanSupport.IContact,
): AutoMovieHumanSide {
  return contact.part.startsWith("left") ? "left" : "right";
}

/*
 * The level-heel goal of a foot: its heel socket's sole normal pointing down
 * at the toe joint's height.
 * Parameter body: The canonical motion body.
 * Parameter part: The foot.
 * Parameter at: The toe joint's goal, world metres.
 * Returns: A fit target on the heel bone.
 */
export function supportTrajectoryHeel(
  body: IAutoMovieMotionHumanBody,
  part: IAutoMovieMotionHumanSupport.Part,
  at: IAutoMovieVector3,
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[part === "leftFoot" ? "heelLeft" : "heelRight"];
  return {
    bone: socket.bone,
    axes: [],
    goal: at,
    normal: { local: socket.normal, world: { x: 0, y: -1, z: 0 } },
  };
}

/*
 * The level-heel goals of the trajectory's level feet among the contacts.
 * Parameter body: The canonical motion body.
 * Parameter trajectory: The route's requirements, if any.
 * Parameter contacts: The key's contacts.
 * Parameter place: Where they are.
 * Returns: One heel goal per placed level foot; none without a trajectory.
 */
export function supportTrajectoryLevels(
  body: IAutoMovieMotionHumanBody,
  trajectory: ISupportTrajectoryTrajectory | undefined,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  place: SupportTrajectoryPlace,
): IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  const level: ISupportTrajectoryTrajectory["level"] = trajectory?.level;
  if (level === undefined) return [];
  return contacts.flatMap(
    (
      contact: IAutoMovieMotionHumanSupport.IContact,
    ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
      if (!contact.part.endsWith("Foot") || !level(contact)) return [];
      const point: IAutoMovieVector3 | null = place(contact);
      return point === null
        ? []
        : [supportTrajectoryHeel(body, contact.part, point)];
    },
  );
}

/*
 * The free-foot writers of one stretch of a step that passes waypoints:
 * stretch 0 runs from the old place to the first waypoint, stretch k from
 * waypoint k to k + 1, and stretch `steps` to the new place.
 * Parameter yaw: The heading each foot keeps, degrees: the one it leaves with.
 * Parameter crossings: The step's moving limbs.
 * Parameter index: The stretch.
 * Parameter steps: The number of waypoints of the longest crossing.
 * Parameter from: The old place lookup.
 * Parameter to: The new place lookup.
 * Returns: One stretch per foot that has waypoints and placed ends.
 */
export function supportTrajectorySwings(
  yaw: (foot: AutoMovieHumanSide) => number,
  crossings: readonly ISupportTrajectoryCrossing[],
  index: number,
  steps: number,
  from: SupportTrajectoryPlace,
  to: SupportTrajectoryPlace,
): ISupportTrajectoryLeg[] {
  const legs: ISupportTrajectoryLeg[] = [];
  for (const crossing of crossings) {
    const waypoints: readonly IAutoMovieVector3[] = crossing.waypoints;
    if (waypoints.length === 0 || !crossing.contact.part.endsWith("Foot"))
      continue;
    const start: IAutoMovieVector3 | null =
      index === 0
        ? from(crossing.previous)
        : waypoints[Math.min(index, waypoints.length) - 1]!;
    const end: IAutoMovieVector3 | null =
      index === steps
        ? to(crossing.contact)
        : waypoints[Math.min(index, waypoints.length - 1)]!;
    if (start === null || end === null) continue;
    legs.push({
      side: side(crossing.contact),
      yaw: yaw(side(crossing.contact)),
      from: start,
      to: end,
    });
  }
  return legs;
}

/*
 * The free-foot writer of one stretch, carried by the root between the
 * interval's two keys.
 * Parameter body: The canonical motion body.
 * Parameter leg: The stretch.
 * Parameter rootFrom: The root at the interval's first key, world metres.
 * Parameter rootTo: The root at its second key, world metres.
 * Parameter turns: The foot's world rotations at the interval's two keys; it
 * turns from the first to the second over the stretch, flat at `leg.yaw`
 * when absent.
 * Returns: The writer.
 */
export function supportTrajectoryCarried(
  body: IAutoMovieMotionHumanBody,
  leg: ISupportTrajectoryLeg,
  rootFrom: IAutoMovieVector3,
  rootTo: IAutoMovieVector3,
  turns?: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
): SupportTrajectoryWrite {
  // A place on the floor plane is the sole's, the foot bearing flat on it;
  // the trajectory is the toes' joint's, which then stands its flat height
  // above the floor.
  const joint: number = prepareHumanFootPoint(
    body,
    leg.side,
    "mtp",
  )({
    ankle: { x: 0, y: body.measure.ankleHeight, z: 0 },
    rotation: HumanFootRotation(0, 0),
  }).y;
  function toes(point: IAutoMovieVector3): IAutoMovieVector3 {
    return supportContactOnFloor(point)
      ? { ...point, y: point.y + joint }
      : point;
  }
  return prepareSupportFootTrajectory(
    body,
    leg.side,
    leg.yaw,
    toes(leg.from),
    toes(leg.to),
    false,
    rootFrom,
    rootTo,
    turns,
  );
}

/*
 * The flat-foot writers of the trajectory's level feet at every key and over
 * every interval that holds them at both ends.
 * Parameter body: The canonical motion body.
 * Parameter trajectory: The route's requirements, if any.
 * Parameter keys: The solved keys in order.
 * Returns: The writers, or undefined without a level predicate.
 */
export function supportTrajectoryBearings(
  body: IAutoMovieMotionHumanBody,
  trajectory: ISupportTrajectoryTrajectory | undefined,
  keys: readonly ISupportTrajectoryKey[],
): ISupportTrajectoryBearings | undefined {
  const level: ISupportTrajectoryTrajectory["level"] = trajectory?.level;
  if (level === undefined) return undefined;
  // A foot holds one heading on its place for as long as it bears there:
  // the heading the first key placing it there solved.
  const held: IHeldHeading[] = [];
  function headingOf(
    key: ISupportTrajectoryKey,
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): number {
    const known: IHeldHeading | undefined = held.find(
      (h: IHeldHeading): boolean => supportContactSame(h.contact, contact),
    );
    if (known !== undefined) return known.heading;
    const heading: number = supportTrajectoryFootHeading(
      body,
      key.posture,
      side(contact),
    );
    held.push({ contact, heading });
    return heading;
  }
  const placed: IPlacedBearing[][] = keys.map(
    (key: ISupportTrajectoryKey): IPlacedBearing[] =>
      key.contacts.flatMap(
        (contact: IAutoMovieMotionHumanSupport.IContact): IPlacedBearing[] => {
          if (!contact.part.endsWith("Foot") || !level(contact)) return [];
          const point: IAutoMovieVector3 | null = key.place(contact);
          if (point === null) return [];
          return [
            {
              contact,
              // The foot keeps the heading its key solved it to (turned out
              // from the body's), so writing it flat does not swing its
              // ankle about the toes' joint.
              write: prepareSupportFootTrajectory(
                body,
                side(contact),
                headingOf(key, contact),
                point,
                point,
                true,
              ),
            },
          ];
        },
      ),
  );
  return {
    keys: placed.map((bearing: IPlacedBearing[]): SupportTrajectoryWrite[] =>
      bearing.map((b: IPlacedBearing): SupportTrajectoryWrite => b.write),
    ),
    intervals: placed.map(
      (bearing: IPlacedBearing[], index: number): SupportTrajectoryWrite[] =>
        bearing
          .filter(
            (b: IPlacedBearing): boolean =>
              keys[index + 1]?.contacts.some(
                (next: IAutoMovieMotionHumanSupport.IContact): boolean =>
                  supportContactSame(b.contact, next),
              ) ?? false,
          )
          .map((b: IPlacedBearing): SupportTrajectoryWrite => b.write),
    ),
  };
}

/*
 * The heading a posture turns a foot to, degrees: its posed foot's.
 * Parameter body: The canonical motion body.
 * Parameter posture: The posture.
 * Parameter foot: Which foot.
 * Returns: The foot's heading about the vertical, degrees.
 */
export function supportTrajectoryFootHeading(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  foot: AutoMovieHumanSide,
): number {
  const bone: AutoMovieHumanoidBone = `${foot}Foot`;
  return humanFootHeading(
    poseBones(body, resolveHumanPosture(body, posture).pose, [bone])[
      AutoMovieEngineBoneIndex[bone]
    ]!.worldRotation,
  );
}

/*
 * Apply writers in order.
 * Parameter writes: The writers; none when undefined.
 * Parameter posture: The posture they start from.
 * Parameter share: The interval's share.
 * Returns: The written posture.
 */
export function supportTrajectoryApply(
  writes: readonly SupportTrajectoryWrite[] | undefined,
  posture: IAutoMovieMotionHumanPosture,
  share: number,
): IAutoMovieMotionHumanPosture {
  if (writes === undefined) return posture;
  return writes.reduce(
    (
      current: IAutoMovieMotionHumanPosture,
      write: SupportTrajectoryWrite,
    ): IAutoMovieMotionHumanPosture => write(current, share),
    posture,
  );
}
