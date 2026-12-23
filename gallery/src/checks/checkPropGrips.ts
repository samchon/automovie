import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { SCENES } from "../scenes/SCENES";
import type { IScene } from "../scenes/structures/IScene";
import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/** Seconds within which two recorded instants are one. */
const INSTANT: number = 1e-6;

/**
 * Check every grip in every action of every performer: what a part of the body
 * grips stays where the part took it.
 *
 * A grip window names what is held: a prop, a point of a moving part such as a
 * cart's handle or a door's pull, a particle of a soft prop, a partner's region
 * or a partner's segment. From the window's first instant to its last, the held
 * point keeps its place in the gripping part's frame, moved only by the
 * window's declared in-hand motion, within the distance a contact site may lie
 * from where it is held (`AutoMovieGeometryFilmToleranceOperations.FILM_SITE`).
 * A hand that slides along a handle, lets a cart roll ahead or lags a door leaf
 * breaks it.
 *
 * A grip whose held point the performance cannot give is a finding of its own,
 * never a silent pass. So is a hand that takes a prop into its custody with no
 * grip declared on it.
 *
 * Each window is read at every 120 Hz sample and its ends; the samples search
 * for counterexamples and prove nothing between them.
 *
 * @todo The compiler's interval clearance certificate bounds a figure against
 *   fixed solids alone. Once it bounds two moving subjects, it replaces these
 *   samples and `RATE`.
 */
export namespace checkPropGrips {
  /** Every take of every composed scene with a performer. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.filter(
    ({ composition }: IScene): boolean => composition !== null && composition.performers.length !== 0,
  ).map(({ id, takes }: IScene): checkSceneTakes.IReader => ({
    scene: id,
    takes: takes.map((_: IScene.ITake, index: number): number => index),
    read,
  }));

  /** What a grip window holds, and by what. */
  export interface IGrip {
    /** The performer. */
    subject: string;

    /** The program of the action holding the grip. */
    action: string;

    /** The gripping part. */
    part: IAutoMoviePerformanceReader.IContact["part"];

    /** The held prop or partner, with its point, particle, region or bone when the grip names one. */
    held: string;
  }

  /** The worst slip of one grip window. */
  export interface ISlip extends IGrip {
    /** Film second of the worst slip. */
    time: number;

    /** Metres the held point moved in the gripping part's frame. */
    slip: number;
  }

  /** A grip window whose slip the performance cannot give. */
  export interface IUnread extends IGrip {
    /** Why it cannot be read. */
    reason: string;
  }

  /** Every grip window of a performance, each measured or unread. */
  export interface IReport {
    /** The worst slip of each window measured. */
    slips: ISlip[];

    /** The windows that could not be measured. */
    unread: IUnread[];
  }

  /**
   * Measure every grip window of every performer.
   *
   * @param performance The played performance reader.
   * @returns Each window's worst slip, and the windows that cannot be read.
   */
  export function measure(performance: IAutoMoviePerformanceReader): IReport {
    const windows: IWindow[] = [];
    const unread: IUnread[] = [];
    for (const [index, contact] of performance.contacts.entries()) {
      if (contact.kind !== "grip" || contact.end <= contact.start) continue;
      const grip: IGrip = {
        subject: contact.performer,
        action: programOf(performance, contact),
        part: contact.part,
        held: nameOf(contact.support),
      };
      if (contact.part === "seat" || contact.part === "back") {
        unread.push({ ...grip, reason: `no single bone carries the ${contact.part}` });
        continue;
      }
      windows.push({
        ...grip,
        index,
        contact,
        bone: AutoMovieGeometryBoneIndex[contact.part],
        held: grip.held,
        read: prepareHeld(performance, contact),
        taken: null,
        worst: { time: contact.start, slip: 0 },
      });
    }
    unread.push(...undeclared(performance));
    const open: Set<IWindow> = new Set(windows);
    for (const time of instants(windows)) {
      const active: IWindow[] = [...open].filter(
        ({ contact }: IWindow): boolean => contact.start <= time && time <= contact.end,
      );
      if (active.length === 0) continue;
      // Every window open at the instant reads the same sample.
      const sample: IAutoMoviePerformanceReader.ISample = readPerformance.sample(performance, time);
      for (const window of active)
        try {
          observe(window, sample, time);
        } catch (error: unknown) {
          open.delete(window);
          unread.push({
            subject: window.subject,
            action: window.action,
            part: window.part,
            held: window.held,
            reason: error instanceof Error ? error.message : String(error),
          });
        }
    }
    return {
      slips: windows.filter((window: IWindow): boolean => open.has(window)).map(
        ({ subject, action, part, held, worst }: IWindow): ISlip => ({ subject, action, part, held, ...worst }),
      ),
      unread,
    };
  }
}

/** One grip window while it is measured. */
interface IWindow extends checkPropGrips.IGrip {
  /** Its place in the performance's contacts, which a sample's in-hand displacements name. */
  index: number;

  /** The contact. */
  contact: IAutoMoviePerformanceReader.IContact;

  /** The index of the bone carrying the gripping part. */
  bone: number;

  /** The held point in the world. */
  read: IHeld;

  /** The held point in the part's frame at the window's first instant, null before it. */
  taken: IAutoMovieVector3 | null;

  /** The largest slip so far. */
  worst: { time: number; slip: number };
}

/** Read a window's held point in the world at a film second. */
type IHeld = (time: number, sample: IAutoMoviePerformanceReader.ISample) => IAutoMovieVector3;

function read({ performance, take }: checkSceneTakes.IPlayed): number {
  const { slips, unread }: checkPropGrips.IReport = checkPropGrips.measure(performance);
  const broken: string[] = [
    ...slips
      .filter(({ slip }: checkPropGrips.ISlip): boolean => slip > AutoMovieGeometryFilmToleranceOperations.FILM_SITE)
      .map(({ subject, action, part, held, time, slip }: checkPropGrips.ISlip): string =>
        `${subject}.${action} ${part} slips ${(slip * 1000).toFixed(3)} mm on ${held} at ${time.toFixed(4)} s`),
    ...unread.map(({ subject, action, part, held, reason }: checkPropGrips.IUnread): string =>
      `${subject}.${action} ${part} on ${held} cannot be read: ${reason}`),
  ];
  assert.equal(broken.length, 0, `${take.label}: ${broken.join(", ")}`);
  return slips.length;
}

/** The props a hand takes during the film with no grip declared on them. */
function undeclared({ actions, contacts, custody, interval }: IAutoMoviePerformanceReader): checkPropGrips.IUnread[] {
  return custody.flatMap((row: IAutoMoviePerformanceReader.ICustody): checkPropGrips.IUnread[] => {
    const { bone, carrier, prop, interval: { start } } = row;
    if ((bone !== "leftHand" && bone !== "rightHand") || start <= interval.start + INSTANT) return [];
    // A hold is recorded in several rows when the prop moves in the hand.
    const held: boolean = custody.some((other): boolean =>
      other !== row && other.prop === prop && other.carrier === carrier && other.bone === bone &&
      other.interval.start < start && other.interval.end >= start - INSTANT);
    const declared: boolean = contacts.some((contact): boolean =>
      contact.kind === "grip" && contact.performer === carrier && contact.part === bone &&
      contact.support.kind === "prop" && contact.support.subject === prop &&
      contact.start <= start + INSTANT && contact.end > start);
    if (held || declared) return [];
    const action: string = actions.find((candidate): boolean =>
      candidate.performer === carrier && candidate.interval.start <= start && start <= candidate.interval.end,
    )?.program ?? "no action";
    return [{ subject: carrier, action, part: bone, held: prop, reason: `the hand takes it at ${start} s with no grip declared` }];
  });
}

/** Compare a window's held point with where its part took it. */
function observe(window: IWindow, sample: IAutoMoviePerformanceReader.ISample, time: number): void {
  const part: IAutoMovieRigidTransform = boneOf(sample, window.subject, window.bone);
  const local: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareLocalPoint(part)(window.read(time, sample));
  if (window.taken === null) {
    window.taken = local;
    return;
  }
  const inHand: IAutoMoviePerformanceReader.IGrip | undefined = sample.inHand.find(
    ({ contact }: IAutoMoviePerformanceReader.IGrip): boolean => contact === window.index,
  );
  const expected: IAutoMovieVector3 = inHand === undefined
    ? window.taken
    : AutoMovieGeometryRigidTransform.preparePoint(inHand.displacement)(window.taken);
  const slip: number = AutoMovieGeometryVector3.distance(local, expected);
  if (slip > window.worst.slip) window.worst = { time, slip };
}

/** Every 120 Hz sample of each window from its start, and both its ends, once each. */
function instants(windows: readonly IWindow[]): number[] {
  const times: Set<number> = new Set();
  for (const { contact: { start, end } } of windows) {
    times.add(start).add(end);
    for (let i: number = Math.floor(start * RATE) + 1; i / RATE < end; ++i) times.add(i / RATE);
  }
  return [...times].sort((a: number, b: number): number => a - b);
}

/** Bind the reader of what one grip holds. */
function prepareHeld(
  performance: IAutoMoviePerformanceReader,
  { performer, part, support }: IAutoMoviePerformanceReader.IContact,
): IHeld {
  if (support.kind === "ground") {
    const { point, frame } = support;
    if (point === undefined) return (): never => assert.fail("the grip names no point of the ground");
    const fixed: IAutoMovieVector3 = frame === undefined
      ? point
      : AutoMovieGeometryRigidTransform.preparePoint(frame)(point);
    return (): IAutoMovieVector3 => fixed;
  }
  if (support.kind === "person") {
    if (support.region !== undefined) {
      const region = readPerformance.aim(performance, performer, support.subject === performer
        ? { kind: "self", region: support.region }
        : { kind: "person", subject: support.subject, region: support.region });
      return (time: number): IAutoMovieVector3 => region(time).point;
    }
    return prepareSegment(performance, performer, part, support.subject, support.bone);
  }
  const { subject, point, materialParticle } = support;
  if (materialParticle !== undefined)
    return (time: number): IAutoMovieVector3 => {
      const particles = performance.soft(subject, { filmSecond: time });
      if (!particles.success) return assert.fail(particles.errors.map(({ reason }) => reason).join("\n"));
      const [x, y, z] = particles.value.slice(3 * materialParticle, 3 * materialParticle + 3);
      assert(x !== undefined && y !== undefined && z !== undefined, `${subject} has no particle ${materialParticle}`);
      return { x, y, z };
    };
  // An object that performs its own movement is a performer, whose sites come from its pose.
  const performs: boolean = performance.actions.some((action) => action.performer === subject);
  if (point !== undefined && performs) {
    const site = readPerformance.sitePoint(performance, subject, point);
    return (time: number): IAutoMovieVector3 => site(time);
  }
  const frame = readPerformance.prop(performance, subject, point);
  return (time: number): IAutoMovieVector3 => frame(time).position;
}

/**
 * A partner's segment held anywhere along its bone: the palm's point as the
 * hand closes, carried by the partner's bone from there on.
 */
function prepareSegment(
  performance: IAutoMoviePerformanceReader,
  performer: string,
  part: IAutoMoviePerformanceReader.IContact["part"],
  partner: string,
  bone: AutoMovieHumanoidBone,
): IHeld {
  if (part !== "leftHand" && part !== "rightHand")
    return (): never => assert.fail(`the grip names no point of the ${part}`);
  const palm = readPerformance.regionPoint(performance, performer, part === "leftHand" ? "palmLeft" : "palmRight");
  const index: number = AutoMovieGeometryBoneIndex[bone];
  let taken: IAutoMovieVector3 | undefined;
  return (time: number, sample: IAutoMoviePerformanceReader.ISample): IAutoMovieVector3 => {
    const segment: IAutoMovieRigidTransform = boneOf(sample, partner, index);
    taken ??= AutoMovieGeometryRigidTransform.prepareLocalPoint(segment)(palm(time));
    return AutoMovieGeometryRigidTransform.preparePoint(segment)(taken);
  };
}

/** A performer's bone in the world on one sample. */
function boneOf(
  sample: IAutoMoviePerformanceReader.ISample,
  subject: string,
  index: number,
): IAutoMovieRigidTransform {
  const actor = sample.performers.find(({ id }: IAutoMoviePerformanceReader.ISubject): boolean => id === subject);
  const bone = actor?.bones?.[index];
  assert(actor && bone, `${subject} has no such bone at ${sample.filmSecond} s`);
  return AutoMovieGeometryRigidTransform.prepareCompose(actor.root)({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  });
}

/** The program of the action whose interval holds the contact, or the action's id. */
function programOf(
  performance: IAutoMoviePerformanceReader,
  { performer, action, start, end }: IAutoMoviePerformanceReader.IContact,
): string {
  return performance.actions.find(
    (candidate: IAutoMoviePerformanceReader.IAction): boolean =>
      candidate.performer === performer &&
      candidate.action === action &&
      candidate.interval.start <= start + 1e-9 &&
      candidate.interval.end >= end - 1e-9,
  )?.program ?? action;
}

/** What a support names, for the report. */
function nameOf(support: IAutoMoviePerformanceReader.IContact["support"]): string {
  if (support.kind === "ground") return "the ground";
  if (support.kind === "person") return `${support.subject}.${support.region ?? support.bone}`;
  const part: string | number | undefined = support.point ?? support.materialParticle;
  return part === undefined ? support.subject : `${support.subject}.${part}`;
}
