import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { supportWindowsBearing } from "./supportWindows";
import { supportContactSame } from "./supportContact";
import { supportContactOnFloors } from "./supportContact";
import { supportContactPoints } from "./supportContact";

/*
 * Identify inherited support at entry and record unnamed floor placements.
 * Parameter body: The same body at every key.
 * Parameter entryState: The actual displayed entry and its support report.
 * Parameter contacts: The first stance's contacts.
 * Parameter at: The first stance's initial named target lookup, world metres.
 * Parameter context: The performing subject and shared `on` target.
 * Returns: The inherited contacts and the sequence-local floor placements.
 */
export function prepareSupportFloor(
  body: IAutoMovieMotionHumanBody,
  entryState: IAutoMovieMotionHumanEntryState,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  at: (contact: IAutoMovieMotionHumanSupport.IContact) => Point,
  context: Parameters<typeof supportWindowsBearing>[0],
): IFloor {
  // A bearing support held across stances does not slide: one without a
  // place keeps where its first key laid it, or its entry place for a part
  // the body already rests on as it enters.
  const entry: IAutoMovieMotionHumanPosture = entryState.posture;
  const laid: ILaid[] = [];
  function place(
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): IAutoMovieVector3 | undefined {
    return laid.find((item: ILaid): boolean =>
      supportContactSame(item.contact, contact),
    )?.at;
  }
  /*
   * Read each newly held floor datum once on this exact key, preserving first
   * contact identity.
   */
  function recordFloors(
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  ): void {
    const added: IAutoMovieMotionHumanSupport.IContact[] = [];
    for (const contact of contacts) {
      if (contact.target !== undefined) continue;
      if (
        place(contact) !== undefined ||
        added.some((other: IAutoMovieMotionHumanSupport.IContact): boolean =>
          supportContactSame(other, contact),
        )
      )
        continue;
      added.push(contact);
    }
    const points: IAutoMovieVector3[] = supportContactOnFloors(
      body,
      posture,
      added.map(
        (
          contact: IAutoMovieMotionHumanSupport.IContact,
        ): IAutoMovieMotionHumanSupport.Part => contact.part,
      ),
    );
    for (let i: number = 0; i < added.length; ++i)
      laid.push({ contact: added[i]!, at: points[i]! });
  }
  // The film names the lying window "back" in every orientation. Its
  // world support identifies the ground, and the displayed trunk tells
  // which surface is already bearing on it.
  const frontUp: number =
    entryState.base.kind === "lying"
      ? AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(entry), {
          x: 0,
          y: 0,
          z: 1,
        }).y
      : 0;
  const matched: IAutoMovieMotionHumanSupport.IContact[] = [];
  const named: IPrepareSupportFloorNamedItem[] = [];
  for (const contact of contacts) {
    if (
      contact.step === true ||
      (contact.part === "front" && frontUp >= 0) ||
      (contact.part === "back" && frontUp <= 0)
    )
      continue;
    const identity:
      | Pick<IAutoMovieMotionHumanContactWindow, "part" | "kind" | "support">
      | undefined = supportWindowsBearing(context, contact);
    if (
      identity === undefined ||
      !entryState.supports.some(
        (bearing: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
          bearing.part === identity.part &&
          bearing.kind === identity.kind &&
          sameFrame(bearing.support, identity.support),
      )
    )
      continue;
    const target: Point = at(contact);
    const ground: boolean = identity.support.kind === "ground";
    if (target === null) {
      if (ground) matched.push(contact);
    } else if (!ground || supportContactOnFloor(target))
      named.push({ contact, at: target, ground });
  }
  const datum: IAutoMovieVector3[] = supportContactPoints(body, entry, named);
  named.forEach(
    (observation: IPrepareSupportFloorNamedItem, index: number): void => {
      const achieved: IAutoMovieVector3 = datum[index]!;
      const target: IAutoMovieVector3 = observation.at;
      if (
        Math.hypot(
          target.x - achieved.x,
          observation.ground ? 0 : target.y - achieved.y,
          target.z - achieved.z,
        ) <= SAME_PLACE
      )
        matched.push(observation.contact);
    },
  );
  const inherited: IAutoMovieMotionHumanSupport.IContact[] = contacts.filter(
    (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
      matched.includes(contact),
  );
  recordFloors(entry, inherited);
  return { inherited, place, recordFloors };
}

/*
 * A support point in world metres, or an unnamed floor place.
 */
type Point = IAutoMovieVector3 | null;

/*
 * A contact and where a solved key laid it on the floor.
 */
interface ILaid {
  contact: IAutoMovieMotionHumanSupport.IContact;
  at: IAutoMovieVector3;
}

/*
 * A placed contact compares the entry's achieved point to micrometre precision.
 */
const SAME_PLACE: number = 1e-6;

/*
 * Test the structural support frame identity, independent of point offsets and
 * event labels.
 */
function sameFrame(
  a: IAutoMovieMotionHumanContactWindow.ISupport,
  b: IAutoMovieMotionHumanContactWindow.ISupport,
): boolean {
  if (a.kind === "ground") return b.kind === "ground";
  if (a.kind === "prop")
    return (
      b.kind === "prop" &&
      a.subject === b.subject &&
      (a.point === undefined || b.point === undefined || a.point === b.point)
    );
  return (
    b.kind === "person" &&
    a.subject === b.subject &&
    // Each destination declares the other as `never`, so equal fields mean
    // the same region or the same bone.
    a.region === b.region &&
    a.bone === b.bone
  );
}

/*
 * A support sequence's own instantaneous floor targets.
 */
interface IFloor {
  inherited: readonly IAutoMovieMotionHumanSupport.IContact[];
  place(
    contact: IAutoMovieMotionHumanSupport.IContact,
  ): IAutoMovieVector3 | undefined;
  recordFloors(
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  ): void;
}

interface IPrepareSupportFloorNamedItem {
  contact: IAutoMovieMotionHumanSupport.IContact;
  at: IAutoMovieVector3;
  ground: boolean;
}
