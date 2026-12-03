import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { supportContactOnFloor } from "./supportContactOnFloor";
import { prepareSupportWindowsBearing } from "./supportWindows";
import type { ISupportContactPlaced } from "./supportContact";
import { prepareSupportContactOnFloors } from "./supportContact";
import { prepareSupportContactPoints } from "./supportContact";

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
  contacts: readonly ISupportContactPlaced[],
  at: (contact: ISupportContactPlaced) => Point,
  context: Parameters<typeof prepareSupportWindowsBearing>[0],
): IFloor {
  // A bearing support held across stances does not slide: one without a
  // place keeps where its first key laid it, or its entry place for a part
  // the body already rests on as it enters.
  const entry: IAutoMovieMotionHumanPosture = entryState.posture;
  /*
   * Read each newly held floor datum once on this exact key, preserving first
   * contact identity.
   */
  function record(
    laid: SupportFloorLaid,
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
  ): SupportFloorLaid {
    const firsts: (ISupportContactPlaced | undefined)[] = [];
    for (const contact of contacts)
      if (
        contact.target === undefined &&
        laid[contact.identity] === undefined &&
        firsts[contact.identity] === undefined
      )
        firsts[contact.identity] = contact;
    const added: readonly ISupportContactPlaced[] = contacts.filter(
      (contact: ISupportContactPlaced): boolean =>
        firsts[contact.identity] === contact,
    );
    if (added.length === 0) return laid;
    const points: readonly IAutoMovieVector3[] = prepareSupportContactOnFloors(
      body,
      added.map(
        ({ part }: ISupportContactPlaced): ISupportContactPlaced["part"] =>
          part,
      ),
    )(posture);
    const out: (IAutoMovieVector3 | undefined)[] = [...laid];
    added.forEach(({ identity }: ISupportContactPlaced, i: number): void => {
      out[identity] = points[i]!;
    });
    return out;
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
  const bearing: ReturnType<typeof prepareSupportWindowsBearing> =
    prepareSupportWindowsBearing(context);
  const entered: readonly Entered[] = contacts.map(
    (contact: ISupportContactPlaced): Entered => {
      if (
        contact.step === true ||
        (contact.part === "front" && frontUp >= 0) ||
        (contact.part === "back" && frontUp <= 0)
      )
        return undefined;
      const identity: ReturnType<typeof bearing> = bearing(contact);
      if (
        identity === undefined ||
        !entryState.supports.some(
          (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
            support.part === identity.part &&
            support.kind === identity.kind &&
            sameFrame(support.support, identity.support),
        )
      )
        return undefined;
      const target: Point = at(contact);
      const ground: boolean = identity.support.kind === "ground";
      if (target === null) return ground ? true : undefined;
      return !ground || supportContactOnFloor(target)
        ? { contact, at: target, ground }
        : undefined;
    },
  );
  const named: readonly INamed[] = entered.filter(
    (one: Entered): one is INamed => typeof one === "object",
  );
  const datum: readonly IAutoMovieVector3[] = prepareSupportContactPoints(
    body,
    named,
  )(entry);
  const held: readonly boolean[] = named.map(
    ({ at: target, ground }: INamed, index: number): boolean => {
      const achieved: IAutoMovieVector3 = datum[index]!;
      return (
        Math.hypot(
          target.x - achieved.x,
          ground ? 0 : target.y - achieved.y,
          target.z - achieved.z,
        ) <= SAME_PLACE
      );
    },
  );
  const inherited: ISupportContactPlaced[] = [];
  let n: number = 0;
  entered.forEach((one: Entered, i: number): void => {
    const holds: boolean = one === true || (one !== undefined && held[n]!);
    if (typeof one === "object") ++n;
    if (holds) inherited.push(contacts[i]!);
  });
  return { inherited, laid: record([], entry, inherited), record };
}

/*
 * A support point in world metres, or an unnamed floor place.
 */
type Point = IAutoMovieVector3 | null;

/*
 * Where the keys so far laid each contact on the floor, by its identity.
 */
export type SupportFloorLaid = readonly (IAutoMovieVector3 | undefined)[];

/*
 * A contact the entry may hold: held outright, named and still to be compared,
 * or not held.
 */
type Entered = true | INamed | undefined;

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
  /*
   * The contacts the entry already holds.
   */
  inherited: readonly ISupportContactPlaced[];

  /*
   * Where the entry lays them.
   */
  laid: SupportFloorLaid;

  /*
   * The floor places with a key's newly held contacts laid on it.
   */
  record(
    laid: SupportFloorLaid,
    posture: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
  ): SupportFloorLaid;
}

interface INamed {
  contact: ISupportContactPlaced;
  at: IAutoMovieVector3;
  ground: boolean;
}