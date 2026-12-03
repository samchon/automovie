import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareSupportFootTrajectory } from "./prepareSupportFootTrajectory";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { supportContactOnFloor } from "./supportContactOnFloor";
import {
  supportContactsByIdentity,
  type ISupportContactPlaced,
  type ISupportContactStance,
  type SupportContactPlace,
} from "./supportContact";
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
  /** The first stance is the already verified material contact set at time zero. */
  openingStance?: true;

  /*
   * The route's placed stances, including the contact identities its other
   * readers use. Prepare these from the same stances the support law solves.
   */
  placements?: readonly ISupportContactStance[];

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
   * The place and outward normal the route staged for a contact, read by the
   * contact's identity in the plan; the contact's own target when undefined.
   */
  staged?(contact: ISupportContactPlaced): ISupportTrajectoryStaged | undefined;

  /*
   * The named material frame a staged route keeps through an interval.
   * Omission keeps the solved world endpoint motion.
   */
  material?: PrepareSupportIntervalMaterial;

  /*
   * The contact's point must stay on its authored material station. Fit it
   * within half the film slip bound at each key so two retained keys cannot
   * drift apart by more than the full bound.
   */
  fixedStation?(contact: ISupportContactPlaced): boolean;
}

/*
 * A point a route staged for a contact and the outward normal of the surface it
 * lies on.
 */
export interface ISupportTrajectoryStaged {
  /*
   * The point, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * The surface's outward unit normal.
   */
  normal: IAutoMovieVector3;
}

/*
 * A writer of one foot onto its trajectory at a ratio in [0, 1] of the interval.
 */
export type SupportTrajectoryWrite = (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture;

/*
 * One stepping limb's move with the waypoints its trajectory gives.
 */
export interface ISupportTrajectoryCrossing {
  /*
   * The contact the limb steps to.
   */
  contact: ISupportContactPlaced;

  /*
   * The contact it leaves.
   */
  previous: ISupportContactPlaced;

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
  contacts: readonly ISupportContactPlaced[];

  /*
   * Where those contacts are.
   */
  place: SupportContactPlace;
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
 * A level contact and its flat-foot writer.
 */
interface IPlacedBearing {
  /*
   * The bearing contact.
   */
  contact: ISupportContactPlaced;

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
 * Returns: A fit target on the heel bone, by the toe joint's goal, world metres.
 */
export function prepareSupportTrajectoryHeel(
  body: IAutoMovieMotionHumanBody,
  part: IAutoMovieMotionHumanSupport.Part,
): (at: IAutoMovieVector3) => IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    part === "leftFoot"
      ? body.surfaces.sockets.heelLeft
      : body.surfaces.sockets.heelRight;
  return (at) => ({
    bone: socket.bone,
    axes: [],
    goal: at,
    normal: { local: socket.normal, world: { x: 0, y: -1, z: 0 } },
  });
}

/*
 * The level-heel goals of the trajectory's level feet among the contacts.
 * Parameter body: The canonical motion body.
 * Parameter trajectory: The route's requirements, if any.
 * Returns: One heel goal per placed level foot, by the key's contacts and where
 * they are; none without a trajectory.
 */
export function prepareSupportTrajectoryLevels(
  body: IAutoMovieMotionHumanBody,
  trajectory: ISupportTrajectoryTrajectory | undefined,
): (
  contacts: readonly ISupportContactPlaced[],
  place: SupportContactPlace,
) => IAutoMovieMotionHumanBodyFitTypes.ITarget[] {
  const level: ISupportTrajectoryTrajectory["level"] = trajectory?.level;
  if (level === undefined)
    return (): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => [];
  const left: ReturnType<typeof prepareSupportTrajectoryHeel> =
    prepareSupportTrajectoryHeel(body, "leftFoot");
  const right: ReturnType<typeof prepareSupportTrajectoryHeel> =
    prepareSupportTrajectoryHeel(body, "rightFoot");
  return (contacts, place) =>
    contacts.flatMap(
      (
        contact: ISupportContactPlaced,
      ): IAutoMovieMotionHumanBodyFitTypes.ITarget[] => {
        if (!foot(contact) || !level(contact)) return [];
        const point: IAutoMovieVector3 | null = place(contact);
        return point === null
          ? []
          : [contact.part === "leftFoot" ? left(point) : right(point)];
      },
    );
}

/*
 * Whether a contact is a foot's.
 */
function foot(contact: IAutoMovieMotionHumanSupport.IContact): boolean {
  return contact.part === "leftFoot" || contact.part === "rightFoot";
}

/*
 * The free-foot stretches of a step that passes waypoints, by their index:
 * stretch 0 runs from the old place to the first waypoint, stretch k from
 * waypoint k to k + 1, and stretch `steps` to the new place.
 * Parameter yaw: The heading each foot keeps, degrees: the one it leaves with.
 * Parameter crossings: The step's moving limbs.
 * Parameter steps: The number of waypoints of the longest crossing.
 * Parameter from: The old place lookup.
 * Parameter to: The new place lookup.
 * Returns: One stretch per foot that has waypoints and placed ends, by the
 * stretch's index.
 */
export function prepareSupportTrajectorySwings(
  yaw: (foot: AutoMovieHumanSide) => number,
  crossings: readonly ISupportTrajectoryCrossing[],
  steps: number,
  from: SupportContactPlace,
  to: SupportContactPlace,
): (index: number) => ISupportTrajectoryLeg[] {
  const swinging: readonly ISwinging[] = crossings.flatMap(
    ({ contact, previous, waypoints }): ISwinging[] =>
      waypoints.length === 0 || !foot(contact)
        ? []
        : [
            {
              side: side(contact),
              yaw: yaw(side(contact)),
              waypoints,
              previous,
              contact,
            },
          ],
  );
  return (index) =>
    swinging.flatMap((leg: ISwinging): ISupportTrajectoryLeg[] => {
      const start: IAutoMovieVector3 | null =
        index === 0
          ? from(leg.previous)
          : leg.waypoints[Math.min(index, leg.waypoints.length) - 1]!;
      const end: IAutoMovieVector3 | null =
        index === steps
          ? to(leg.contact)
          : leg.waypoints[Math.min(index, leg.waypoints.length - 1)]!;
      return start === null || end === null
        ? []
        : [{ side: leg.side, yaw: leg.yaw, from: start, to: end }];
    });
}

/*
 * A foot that swings over its waypoints, between its contacts.
 */
interface ISwinging {
  side: AutoMovieHumanSide;
  yaw: number;
  waypoints: readonly IAutoMovieVector3[];
  previous: ISupportContactPlaced;
  contact: ISupportContactPlaced;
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
  )()({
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
  const left: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "left");
  const right: ReturnType<typeof prepareSupportTrajectoryFootHeading> =
    prepareSupportTrajectoryFootHeading(body, "right");
  const firsts: ILevel[] = [];
  const levels: readonly (readonly ILevel[])[] = keys.map(
    (key: ISupportTrajectoryKey): ILevel[] =>
      key.contacts.flatMap((contact: ISupportContactPlaced): ILevel[] => {
        if (!foot(contact) || !level(contact)) return [];
        const point: IAutoMovieVector3 | null = key.place(contact);
        if (point === null) return [];
        const first: ILevel | undefined = firsts.find(
          (one: ILevel): boolean => one.contact.identity === contact.identity,
        );
        if (first !== undefined)
          return [{ contact, point, heading: first.heading }];
        const opened: ILevel = {
          contact,
          point,
          heading:
            side(contact) === "left" ? left(key.posture) : right(key.posture),
        };
        firsts.push(opened);
        return [opened];
      }),
  );
  const placed: IPlacedBearing[][] = levels.map(
    (bearing: readonly ILevel[]): IPlacedBearing[] =>
      bearing.map(
        ({ contact, point, heading }: ILevel): IPlacedBearing => ({
          contact,
          // The foot keeps the heading its key solved it to (turned out
          // from the body's), so writing it flat does not swing its
          // ankle about the toes' joint.
          write: prepareSupportFootTrajectory(
            body,
            side(contact),
            heading,
            point,
            point,
            true,
          ),
        }),
      ),
  );
  return {
    keys: placed.map((bearing: IPlacedBearing[]): SupportTrajectoryWrite[] =>
      bearing.map((b: IPlacedBearing): SupportTrajectoryWrite => b.write),
    ),
    intervals: placed.map(
      (bearing: IPlacedBearing[], index: number): SupportTrajectoryWrite[] => {
        const arriving: ReturnType<typeof supportContactsByIdentity> =
          supportContactsByIdentity(keys[index + 1]?.contacts ?? []);
        return bearing
          .filter(
            (b: IPlacedBearing): boolean =>
              arriving[b.contact.identity] !== undefined,
          )
          .map((b: IPlacedBearing): SupportTrajectoryWrite => b.write);
      },
    ),
  };
}

/*
 * A key's level contact, where it is and the heading its first bearing there
 * solved, degrees.
 */
interface ILevel {
  contact: ISupportContactPlaced;
  point: IAutoMovieVector3;
  heading: number;
}

/*
 * The heading a posture turns a foot to, degrees: its posed foot's.
 * Parameter body: The canonical motion body.
 * Parameter foot: Which foot.
 * Returns: The foot's heading about the vertical, degrees, in a posture.
 */
export function prepareSupportTrajectoryFootHeading(
  body: IAutoMovieMotionHumanBody,
  foot: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const left: boolean = foot === "left";
  const index: number = left
    ? AutoMovieEngineBoneIndex.leftFoot
    : AutoMovieEngineBoneIndex.rightFoot;
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    left ? "leftFoot" : "rightFoot",
  ]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (posture) =>
    humanFootHeading(bonesOf(resolve(posture).pose)[index]!.worldRotation);
}

/*
 * Apply writers in order.
 * Parameter writes: The writers; none when undefined.
 * Returns: The written posture, by the posture they start from and the
 * interval's ratio.
 */
export function prepareSupportTrajectoryApply(
  writes: readonly SupportTrajectoryWrite[] | undefined,
): SupportTrajectoryWrite {
  if (writes === undefined) return (posture) => posture;
  return (posture, ratio) =>
    writes.reduce(
      (
        current: IAutoMovieMotionHumanPosture,
        write: SupportTrajectoryWrite,
      ): IAutoMovieMotionHumanPosture => write(current, ratio),
      posture,
    );
}
