import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IHandVisit } from "./IHandVisit";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Prepare the way of a hand that leaves where the body has it, works at a place
 * and comes back.
 *
 * The hand is at its place from the arrival to the release, and passes near its
 * way before and after. The way goes from rest to rest in a straight line (Flash
 * and Hogan, "The coordination of arm movements", Journal of Neuroscience 5(7),
 * 1985, 1688-1703), towards the place where it is at each instant, so that place
 * and attitude stay continuous for a place that moves. A passage divides the way
 * by length and is kept as exactly as the place.
 */
export function prepareHandVisit(visit: IHandVisit): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { context, row: { performer, action, interval }, side, start, arrival, release, back, held,
    contact, limits, stops = [], passage, on, bend, place } = visit;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const path: readonly string[] = [action, side];
  if (start > arrival || arrival > release || (back !== null && back < release))
    return motionFailure("motion.reach", "timing", start > arrival ? start - arrival : arrival > release ? arrival - release
      : release - back!, "seconds in the order of setting out, arriving, letting go and coming back",
      "The hand works before it is there or returns before it lets go.", [...path]);
  const wristOf = (owner: Reader.ISubject | undefined): Frame | undefined => {
    const bone = owner?.bones?.[Index[hand]];
    return owner && bone && Rigid.prepareCompose(owner.root)(Rigid.bone(bone));
  };
  const entered = visit.entered ? undefined : (context.traceEntry ?? context.base)(performer,
    { filmSecond: start, side: held !== undefined && start > 0 ? "left" : "right" });
  if (entered && "success" in entered) return entered;
  const from: Frame | undefined = visit.entered ?? wristOf(entered);
  if (!from) return motionFailure("motion.reach", "reference", performer, "a posed wrist at departure",
    "The hand has no place to set out from.", [...path]);
  const end: number = Math.min(back ?? interval.end, interval.end);
  /** An instant within the action, whose later instants a cut takes away. */
  const within = (second: number, side: Reader.IInstant["side"]): Reader.IInstant =>
    second < interval.end ? { filmSecond: second, side } : { filmSecond: interval.end, side: "left" };
  const letting: Reader.IInstant = within(release, "left");
  const last: Reader.ISubject | undefined = context.base(performer, letting);
  const left: Frame | null = last ? place(letting, last) : null;
  if (!left) return motionFailure("motion.reach", "reference", performer, "a readable place at the release",
    "The hand has no place to let go of.", [...path]);

  const step: number = passage ? V.length(passage) : 0;
  const before = (frame: Frame, u: number): Frame => passage
    ? { position: Rigid.preparePoint(frame)(V.scale(passage, u)), rotation: frame.rotation } : frame;
  /** The film second at which the passage begins or ends, by its share of the whole way. */
  const edge = (there: Frame, away: Frame, at: number, beyond: number): number =>
    step > 0 ? at + (beyond - at) * step / (step + V.distance(before(there, 1).position, away.position)) : at;
  const reaching: Reader.IInstant = within(arrival, "right");
  const arriving: Reader.ISubject | undefined = context.base(performer, reaching);
  const met: Frame | null = arriving ? place(reaching, arriving) : null;
  const staged: number = met ? edge(met, from, arrival, start) : arrival;
  const finish: Frame | undefined = back === null ? undefined : wristOf(context.base(performer, within(back, "left")));
  const cleared: number = back !== null && finish ? edge(left, finish, release, back) : release;
  const blend = (a: Frame, b: Frame, u: number): Frame => ({
    position: V.prepareLerp(a.position, b.position)(u), rotation: Q.prepareSlerp(a.rotation, b.rotation)(u) });
  /** How far the hand is on its way: 1 at its place, 0 where the body has it. */
  const presence = (second: number): number => second < arrival ? share((second - start) / (arrival - start))
    : second <= release || back === null ? 1 : share((back - second) / (back - release));

  return { success: true, value: {
    performer, action, held, limb: `${side}Arm`, start, end,
    keys: [staged, arrival, ...stops, release, cleared]
      .filter((time, i, all) => start < time && time < end && all.indexOf(time) === i),
    terms(instant) {
      const t: number = instant.filmSecond;
      const u: number = presence(t);
      // A hand that moves a prop keeps the choice of its hold on it throughout.
      const grip = held === undefined ? [] : context.grip?.(performer, side, held, t) ?? [];
      const { share: loose, motions } = visit.free(instant);
      // The passage is a way onto the place, so what carries the place carries it too.
      return { span: null, on: staged <= t && (back === null || t <= cleared) ? on?.(instant) ?? null : null,
        free: [...motions.length && u * loose > 0
          ? [{ id: `visit/${performer}/${side}/${action}/${arrival}`, share: u * loose, motions }] : [], ...grip] };
    },
    at(instant, owner) {
      const t: number = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const elbow = owner.bones?.[Index[`${side}LowerArm`]];
      const home: Frame | undefined = wristOf(owner);
      if (!elbow || !home) return motionFailure("motion.reach", "reference", performer, "a posed wrist and elbow",
        "The arm has no posed base.", [...path]);
      // A hand on its way back leaves from where it let go. One that stays goes on with its place.
      const there: Frame | null = t > release && back !== null ? left : place(instant, owner);
      if (!there) return motionFailure("motion.reach", "reference", performer, "a readable place throughout the work",
        "The place of the hand cannot be read.", [...path]);
      const frame: Frame = t < staged ? blend(from, before(there, 1), share((t - start) / (staged - start)))
        : t < arrival ? before(there, 1 - share((t - staged) / (arrival - staged)))
        : t <= release || back === null ? there
        : t < cleared ? before(there, share((t - release) / (cleared - release)))
        : blend(before(there, 1), home, share((t - cleared) / (back - cleared)));
      const kept: boolean = staged <= t && t <= cleared;
      return { success: true, value: {
        point: frame.position, rotation: frame.rotation, reach: kept ? "exact" : "along",
        bend: bend?.(instant, owner, frame) ?? Rigid.preparePoint(owner.root)(elbow.worldPosition),
        ...(arrival <= t && t <= release ? { contact: contact(instant), limits } : {}),
      } };
    },
  } };
}
