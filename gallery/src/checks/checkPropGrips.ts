import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import { readPerformance } from "../takes/package/readPerformance";
import type { checkSceneTakes } from "./checkSceneTakes";
import { requireSceneResult } from "./requireSceneResult";

/** Samples a second for the counterexample search. */
const RATE: number = 120;

/**
 * Check every hand grip on a prop, in every action of every performer: what a
 * hand grips stays where the hand took it.
 *
 * A grip window names the prop and, for a moving part such as a cart's handle
 * or a door's pull, the part's point. From the window's first instant to its
 * last, that point keeps its place in the gripping hand's frame, moved only by
 * the window's declared in-hand motion, within the distance a contact site may
 * lie from where it is held (`AutoMovieGeometryFilmToleranceOperations.FILM_SITE`).
 * A hand that slides along a handle, lets a cart roll ahead or lags a door leaf
 * breaks it.
 *
 * Each window is read at every 120 Hz sample and its ends; the samples search
 * for counterexamples and prove nothing between them.
 */
export namespace checkPropGrips {
  /** The scenes whose handled props this reads, on every published take. */
  export const SCENES: readonly string[] = [
    "heavy-push",
    "workshop",
    "load-the-washer",
    "driving-a-screw",
    "wardrobe-change",
    "car-trip",
    "kitchen-prep-and-clear",
    "rowing",
    "parkour",
    "ball-yard",
  ];

  /** The played takes it reads. */
  export const READERS: readonly checkSceneTakes.IReader[] = SCENES.map(
    (scene: string): checkSceneTakes.IReader => ({ scene, takes: [0, 1, 2, 3], read }),
  );

  /** The worst slip of one grip window. */
  export interface ISlip {
    /** The performer. */
    subject: string;

    /** The action holding the grip. */
    action: string;

    /** The gripping hand. */
    hand: AutoMovieHumanoidBone;

    /** The gripped prop, and its point when the grip names one. */
    prop: string;

    /** Film second of the worst slip. */
    time: number;

    /** Metres the gripped point moved in the hand's frame. */
    slip: number;
  }

  /**
   * Measure every hand grip window of every performer.
   *
   * @param performance The played performance reader.
   * @param subjects The performers to read.
   * @returns Each window's worst slip.
   */
  export function measure(
    performance: IAutoMoviePerformanceReader,
    subjects: readonly string[],
  ): ISlip[] {
    const selected = new Set(subjects);
    const slips: ISlip[] = [];
    for (const [contactIndex, contact] of performance.contacts.entries()) {
      if (!selected.has(contact.performer)) continue;
      const action = performance.actions.find(
        (candidate) =>
          candidate.performer === contact.performer &&
          candidate.action === contact.action &&
          candidate.interval.start <= contact.start + 1e-9 &&
          candidate.interval.end >= contact.end - 1e-9,
      );
      const slip: ISlip | null = window(
        performance,
        contact.performer,
        action?.program ?? contact.action,
        contactIndex,
        contact,
      );
      if (slip !== null) slips.push(slip);
    }
    return slips;
  }
}

function read(played: checkSceneTakes.IPlayed): void {
  const subjects: string[] = played.composition.performers.map(({ subject }) => subject);
  const slips: checkPropGrips.ISlip[] = checkPropGrips.measure(played.performance, subjects);
  const broken: checkPropGrips.ISlip[] = slips.filter(
    ({ slip }: checkPropGrips.ISlip): boolean => slip > AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  );
  assert.equal(
    broken.length,
    0,
    `${played.take.label}: ` +
      broken.map(({ subject, action, hand, prop, time, slip }) =>
        `${subject}.${action} ${hand} slips ${(slip * 1000).toFixed(3)} mm on ${prop} at ${time.toFixed(4)} s`,
      ).join(", "),
  );
}

function window(
  performance: IAutoMoviePerformanceReader,
  subject: string,
  actionName: string,
  contactIndex: number,
  contact: IAutoMoviePerformanceReader.IContact,
): checkPropGrips.ISlip | null {
  const { part, kind, support } = contact;
  if (kind !== "grip" || support.kind !== "prop") return null;
  if (part !== "leftHand" && part !== "rightHand") return null;
  const from: number = contact.start;
  const to: number = contact.end;
  if (!(to > from)) return null;
  const point: string | undefined = support.point;
  const site = point === undefined ? undefined : readPerformance.site(performance, support.subject, point);
  const frame = readPerformance.prop(performance, support.subject);
  const held = (time: number): IAutoMovieVector3 =>
    site === undefined ? frame(time).position : requireSceneResult(site(time)).position;
  const handIndex = AutoMovieGeometryBoneIndex[part];
  const observe = (time: number): { local: IAutoMovieVector3; inHand: IAutoMoviePerformanceReader.IGrip | undefined } => {
    const sample = readPerformance.sample(performance, time);
    const actor = sample.performers.find((candidate) => candidate.id === subject);
    assert(actor !== undefined && actor.bones !== null, `${subject} has keypoint bones at ${time} s`);
    const localBone: IAutoMovieResolvedBone | undefined = actor.bones[handIndex];
    assert(localBone, `${subject} has a ${part}`);
    const worldHand = AutoMovieGeometryRigidTransform.prepareCompose(actor.root)({
      position: localBone.worldPosition,
      rotation: localBone.worldRotation,
    });
    const local = AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(worldHand.rotation),
      AutoMovieGeometryVector3.subtract(held(time), worldHand.position),
    );
    const inHand = sample.inHand.find((entry) => entry.contact === contactIndex);
    return { local, inHand };
  };
  const taken: IAutoMovieVector3 = observe(from).local;
  let worst: checkPropGrips.ISlip = {
    subject,
    action: actionName,
    hand: part,
    prop: point === undefined ? support.subject : `${support.subject}.${point}`,
    time: from,
    slip: 0,
  };
  const times: number[] = [to];
  for (let i: number = 1; from + i / RATE < to; ++i) times.push(from + i / RATE);
  for (const time of times) {
    const { local, inHand } = observe(time);
    const expected: IAutoMovieVector3 = inHand === undefined
      ? taken
      : AutoMovieGeometryVector3.add(
        AutoMovieGeometryQuaternion.rotateVector(inHand.displacement.rotation, taken),
        inHand.displacement.position,
      );
    const slip: number = AutoMovieGeometryVector3.distance(local, expected);
    if (slip > worst.slip) worst = { ...worst, time, slip };
  }
  return worst;
}
