import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootSockets } from "../internal/foot-support/prepareHumanFootSockets";
import { HUMAN_SIGNATURE_CONTACT } from "../internal/human-signature/HUMAN_SIGNATURE_CONTACT";
import { HUMAN_SIGNATURE_HELD } from "../internal/human-signature/HUMAN_SIGNATURE_HELD";
import { HUMAN_SIGNATURE_SLIDE } from "../internal/human-signature/HUMAN_SIGNATURE_SLIDE";
import { HUMAN_SIGNATURE_STRIDE } from "../internal/human-signature/HUMAN_SIGNATURE_STRIDE";
import { createHumanSignatureReader } from "../internal/human-signature/createHumanSignatureReader";
import { measureHumanSignatureFlexion } from "../internal/human-signature/measureHumanSignatureFlexion";
import { measureHumanSignatureGait } from "../internal/human-signature/measureHumanSignatureGait";
import { measureHumanSignatureMean } from "../internal/human-signature/measureHumanSignatureMean";
import { prepareHumanSignatureBearing } from "../internal/human-signature/prepareHumanSignatureBearing";
import { prepareHumanSignatureBones } from "../internal/human-signature/prepareHumanSignatureBones";
import { prepareHumanSignatureCentre } from "../internal/human-signature/prepareHumanSignatureCentre";
import { prepareHumanSignatureElbow } from "../internal/human-signature/prepareHumanSignatureElbow";
import { prepareHumanSignatureHead } from "../internal/human-signature/prepareHumanSignatureHead";
import { prepareHumanSignatureHip } from "../internal/human-signature/prepareHumanSignatureHip";
import { prepareHumanSignatureJoint } from "../internal/human-signature/prepareHumanSignatureJoint";
import { prepareHumanSignatureKnee } from "../internal/human-signature/prepareHumanSignatureKnee";
import { prepareHumanSignatureRegion } from "../internal/human-signature/prepareHumanSignatureRegion";
import {
  prepareHumanSignatureSeparation,
} from "../internal/human-signature/prepareHumanSignatureSeparation";
import { prepareHumanSignatureSole } from "../internal/human-signature/prepareHumanSignatureSole";
import { prepareHumanSignatureSpeed } from "../internal/human-signature/prepareHumanSignatureSpeed";
import { prepareHumanSignatureTimes } from "../internal/human-signature/prepareHumanSignatureTimes";
import { prepareHumanSignatureTrunk } from "../internal/human-signature/prepareHumanSignatureTrunk";
import { signatureForward } from "../internal/signature/signatureForward";

/**
 * The kinematic readings of an act's signature: what human-movement studies
 * measure on a performer, read off the displayed bones of a performance.
 *
 * A production checks its own composition with these the way the vocabulary is
 * checked: perform it, then read, at the instants the act's events name, the
 * quantities the literature reports (the trunk's inclination from vertical in
 * the sagittal plane, joint flexions, the whole-body centre of mass, the head's
 * pitch, which feet bear on the floor, the duty factor and the cadence), and
 * compare each with a cited value in a unit test. No reading knows an action;
 * the bounds and their sources belong to the test.
 *
 * ```ts
 * const reader = AutoMovieMotionHumanSignature.read(
 *   performance,
 *   "a",
 *   body,
 *   0,
 * );
 * const trunk = AutoMovieMotionHumanSignature.prepareTrunk(reader);
 * const lean = trunk(t) - trunk(0);
 * ```
 *
 * Conventions: the performer's forward is the heading given to the reader, so a
 * positive inclination tips the shoulders ahead of the hips; a flexion is 0
 * with the joint straight and grows as it folds; a head pitch is positive when
 * the face turns down. A foot bears on the floor when its lowest sole socket
 * (heel, ball or toe) lies within `CONTACT` of the floor's height and is nearly
 * still over it (`SLIDE`). The trunk reading of a quiet stance is not exactly
 * zero on every body, so a lean is read against the same body's standing
 * value.
 */
export namespace AutoMovieMotionHumanSignature {
  /**
   * A reader of one performer.
   *
   * @param motion The performance, or any motion that displays bones.
   * @param subject The performer.
   * @param body Their body.
   * @param yaw The heading their forward is read along, degrees.
   * @returns The reader.
   */
  export function read(
    motion: IAutoMovieMotionHumanSignature.IMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    yaw: number,
  ): IAutoMovieMotionHumanSignature.IReader {
    return createHumanSignatureReader(motion, subject, body, yaw);
  }

  /**
   * How near the floor a sole socket bears, metres (the 10 mm skin tolerance
   * plus 10 mm).
   */
  export const CONTACT: number = HUMAN_SIGNATURE_CONTACT;

  /**
   * The least time between two strikes of one foot, seconds (provisional: a
   * sprint's stride lasts about 0.45 s, Mero et al. 1992).
   */
  export const STRIDE: number = HUMAN_SIGNATURE_STRIDE;

  /**
   * The horizontal speed below which a low sole counts as bearing, metres per
   * second (provisional: a fifth of a slow walk's speed).
   */
  export const SLIDE: number = HUMAN_SIGNATURE_SLIDE;

  /**
   * Samples a second for a mean or an extreme over a held posture or a whole
   * act: a body settles or moves its trunk over tenths of a second, so ten a
   * second reads it within the bounds' resolution at a third of a 30 Hz film's
   * frames. Swing clearances and contact events keep their own finer rates.
   */
  export const HELD: number = HUMAN_SIGNATURE_HELD;

  /** The performer's bones at a film second. */
  export function prepareBones(
    reader: IAutoMovieMotionHumanSignature.IBones,
  ): (t: number) => IAutoMovieResolvedBones {
    return prepareHumanSignatureBones(reader);
  }

  /**
   * A joint centre of the performer.
   *
   * @param reader The performer.
   * @param bone The bone whose joint it is.
   * @returns The reader of world metres at a film second, which throws an
   *   `Error` when the rig lacks the bone.
   */
  export function prepareJoint(
    reader: IAutoMovieMotionHumanSignature.IBones,
    bone: AutoMovieHumanoidBone,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHumanSignatureJoint(reader, bone);
  }

  /** A heading's forward on the floor. */
  export function forward(yaw: number): IAutoMovieVector3 {
    return signatureForward(yaw);
  }

  /**
   * The trunk's inclination: the line from the hip joints' midpoint to the
   * shoulder joints' midpoint against the vertical, in the sagittal plane,
   * degrees, positive forward. These are the landmarks gait and squat studies
   * take for the trunk segment (the greater trochanters and the acromia, or the
   * joint centres under them), and in ideal standing alignment the plumb line
   * passes through both, so a quiet stance reads about 0 (Kendall, McCreary,
   * Provance, Rodgers and Romani 2005, Muscles: Testing and Function, 5th
   * ed.).
   */
  export function prepareTrunk(
    reader: IAutoMovieMotionHumanSignature.IHeading,
  ): (t: number) => number {
    return prepareHumanSignatureTrunk(reader);
  }

  /**
   * The angle a distal segment turns from its proximal one at a joint: 0
   * straight, degrees.
   */
  export function flexion(
    proximal: IAutoMovieVector3,
    centre: IAutoMovieVector3,
    distal: IAutoMovieVector3,
  ): number {
    return measureHumanSignatureFlexion(proximal, centre, distal);
  }

  /** A knee's flexion, degrees. */
  export function prepareKnee(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    return prepareHumanSignatureKnee(reader, side);
  }

  /** A hip's flexion: the thigh's turn from the trunk's line, degrees. */
  export function prepareHip(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    return prepareHumanSignatureHip(reader, side);
  }

  /** An elbow's flexion, degrees. */
  export function prepareElbow(
    reader: IAutoMovieMotionHumanSignature.IBones,
    side: AutoMovieHumanSide,
  ): (t: number) => number {
    return prepareHumanSignatureElbow(reader, side);
  }

  /**
   * The head's pitch: how far its forward axis points below the horizon,
   * degrees.
   */
  export function prepareHead(
    reader: IAutoMovieMotionHumanSignature.IBones,
  ): (t: number) => number {
    return prepareHumanSignatureHead(reader);
  }

  /**
   * The whole-body centre of mass of the performer, world metres, on the body's
   * own mass model (`body.massModel`, built once with the body).
   */
  export function prepareCentre(
    reader: IAutoMovieMotionHumanSignature.IReader,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHumanSignatureCentre(reader);
  }

  /**
   * A displayed foot's heel, ball and toe sockets.
   *
   * @param body The performer's body.
   * @param side The foot.
   * @returns The reader of the three sockets from displayed bones, world metres,
   *   heel first.
   */
  export function prepareFootSockets(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
  ): (bones: IAutoMovieResolvedBones) => IAutoMovieMotionHumanFoot.ISocket[] {
    return prepareHumanFootSockets(body, side);
  }

  /** The lowest sole socket of a foot, world metres. */
  export function prepareSole(
    reader: IAutoMovieMotionHumanSignature.IReader,
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHumanSignatureSole(reader, side);
  }

  /**
   * Whether a foot bears on a floor at a height: its lowest sole socket is
   * within `CONTACT` of the floor and moves over it slower than `SLIDE`. A
   * swinging foot passes as little as 13 mm over the floor at mid-swing (Winter
   * 1992, Phys Ther 72:45, the minimum toe clearance), so height alone would
   * count it as a contact; a bearing foot is still.
   *
   * @param reader The performer.
   * @param side The foot.
   * @param floor The floor's height under it, metres; 0 when absent.
   * @param origin The first instant of a series the caller reads at 120 Hz or a
   *   divisor of it (`times(origin, …)`). When the film second read is an
   *   instant of the 120 Hz series from it, the speed is read on that series'
   *   own neighbours, the instants the caller reads anyway, in place of the
   *   second less and plus a 120th, which binary rounding puts beside them.
   *   Absent, the latter.
   * @returns The reader of whether the foot bears at a film second.
   */
  export function prepareBears(
    reader: IAutoMovieMotionHumanSignature.IReader,
    side: AutoMovieHumanSide,
    floor: number | undefined = undefined,
    origin?: number,
  ): (t: number) => boolean {
    return prepareHumanSignatureBearing(reader, side, floor, origin);
  }

  /**
   * Instants from `start` to `end` at a rate, each `start + k / rate` from its
   * index: two series from one `start` whose rates divide one another share
   * their common instants bit for bit (`k / 30` is `4k / 120`), where a running
   * sum's rounding would have a film resolved twice at one instant.
   */
  export function times(
    start: number,
    end: number,
    rate: number | undefined = undefined,
  ): number[] {
    return prepareHumanSignatureTimes(start, end, rate);
  }

  /**
   * The gait over a window of steady travel.
   *
   * @param reader The performer.
   * @param start The window's start, seconds.
   * @param end The window's end, seconds.
   * @param rate Samples per second.
   * @returns The duty factor, the cadence and the strikes.
   */
  export function gait(
    reader: IAutoMovieMotionHumanSignature.IReader,
    start: number,
    end: number,
    rate: number | undefined = undefined,
  ): IAutoMovieMotionHumanSignature.IGait {
    return measureHumanSignatureGait(reader, start, end, rate);
  }

  /**
   * The peak speed of a joint centre over a window, metres per second, by
   * central differences at 240 Hz: at each instant of the 240 Hz series from
   * the window's start (`times`), the displacement between the series' own
   * neighbours over the time between them. Neighbouring differences share their
   * instants, so each instant of the series, and one past either end, is read
   * once; an instant less and plus a 240th would lie beside the series by
   * binary rounding and be read apart.
   *
   * @param reader The performer.
   * @param bone The bone whose joint it is.
   * @returns The reader of the peak speed over a window, from its start to its
   *   end, seconds.
   */
  export function prepareSpeed(
    reader: IAutoMovieMotionHumanSignature.IBones,
    bone: AutoMovieHumanoidBone,
  ): (start: number, end: number) => number {
    return prepareHumanSignatureSpeed(reader, bone);
  }

  /**
   * A region of the performer's body placed on their displayed bones.
   *
   * @param reader The performer.
   * @param name The region.
   * @returns The reader of world metres at a film second, which throws an
   *   `Error` when the rig lacks the region's bone.
   */
  export function prepareRegion(
    reader: IAutoMovieMotionHumanSignature.IRegion,
    name: AutoMovieHumanoidRegion,
  ): (t: number) => IAutoMovieVector3 {
    return prepareHumanSignatureRegion(reader, name);
  }

  /**
   * How far apart two performers are: the least signed distance from any joint
   * centre of either to the other's colliders, metres, negative when a joint
   * lies inside the other body.
   *
   * @param reader One performer.
   * @param partner The other, in the same motion.
   * @returns The reader of the least distance at a film second.
   */
  export function prepareApart(
    reader: IAutoMovieMotionHumanSignature.IReader,
    partner: IAutoMovieMotionHumanSignature.IReader,
  ): (t: number) => number {
    return prepareHumanSignatureSeparation(reader, partner);
  }

  /** The mean of a reading over instants. */
  export function mean(
    ts: readonly number[],
    read: (t: number) => number,
  ): number {
    return measureHumanSignatureMean(ts, read);
  }
}
