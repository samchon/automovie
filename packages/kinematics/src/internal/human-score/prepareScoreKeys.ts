import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { poseKeys } from "../human-action/poseKeys";
import { prepareDigitSolver } from "../human-digit/prepareDigitSolver";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { digitChains } from "../human-hand/digitChains";
import { joinDigitTracks } from "../human-hand/joinDigitTracks";
import { jointAngles } from "../human-hand/jointAngles";
import type { prepareHandKeys } from "../human-hand/prepareHandKeys";
import { motionFailure } from "../motion/motionFailure";
import type { IScoreClock } from "./IScoreClock";
import { prepareScoreHand } from "./prepareScoreHand";
import { scoreTarget } from "./scoreTarget";

type Joints = IAutoMovieMotionHumanPosture["joints"];

/**
 * Prepare the fingers of a hand that plays a passage, on the wrist that the body
 * has reached.
 *
 * Every finger is on its site from the touch, down from the strike until it lets
 * go, and up again at the end. Between two notes it goes straight from one site to
 * the next. Fingers that do not play keep the ready pose of the hand. A finger
 * that cannot reach stops where it is nearest, and the contact audit measures it.
 */
export function prepareScoreKeys(
  context: IGoalContext,
  row: Reader.IAction,
  score: IScoreClock,
  side: AutoMovieHumanSide,
  entry: Reader.ISubject,
  entered: readonly IAutoMovieJointPose[],
): ReturnType<typeof prepareHandKeys> {
  const { performer, action, interval: { start, end } } = row;
  const { prop, returnEnd } = score;
  const rig = context.rigs.get(performer);
  const notes = score.contacts.filter((key) => key.side === side && start + key.touch <= end);
  if (!rig?.skeleton || !notes.length) return motionFailure("motion.hand", "reference", performer, "a posed hand and its notes",
    "The playing fingers have no skeleton or nothing to play.", [action, side]);
  const hand = prepareScoreHand(rig, side, notes);
  if (!hand.success) return hand;
  const { joints: ready } = hand.value;
  const own: ReadonlySet<string> = new Set(ready.map(({ bone }) => bone));
  const begin: number = start + score.start;
  const arrival: number = start + Math.min(...notes.map(({ touch, strum }) => strum?.start ?? touch));
  const release: number = start + Math.max(...notes.map(({ rest, strum }) => strum?.end ?? rest));

  const tracks: NonNullable<ReturnType<typeof poseKeys>>[] = [];
  for (const [name, bones] of Object.entries(digitChains(side))) {
    const chain = bones.filter((bone) => own.has(bone));
    if (!chain.length) continue;
    const rest: Joints = jointAngles(ready.filter(({ bone }) => chain.includes(bone)));
    const poses = new Map<number, Joints>([[begin, {}], [arrival, rest]]);
    let last: number = arrival;
    for (const key of notes) {
      if (key.digit.slice(0, -3) !== name) continue;
      const solver = prepareDigitSolver(rig, side, key.digit, Film.FILM_REFINEMENT);
      if (!solver.success) return solver;
      for (const [time, down] of [[key.touch, false], [key.down, true], [key.lift, true], [key.rest, false]] as const) {
        const second: number = start + time;
        if (second > end) break;
        const instant: Reader.IInstant = { filmSecond: second, side: second === end ? "left" : "right" };
        const actor: Reader.ISubject | undefined = context.base(performer, instant);
        if (!actor) return motionFailure("motion.hand", "reference", performer, "a posed wrist",
          "The playing finger cannot read its carrier.", [action, side]);
        const target = scoreTarget(context, prop, key, instant, actor);
        if (!target.success) return target;
        // A key that has no joint of its own is still down by its travel.
        const depth: number = down && !key.drive ? key.travel : 0;
        const point: Vector = V.addScaled(target.value.position,
          Q.rotateVector(target.value.rotation, { x: 0, y: 1, z: 0 }), -depth);
        const { position: translation, rotation } = actor.root;
        poses.set(second, jointAngles(solver.value({ skeleton: rig.skeleton.id,
          root: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
          joints: [...(actor.motion?.pose.joints ?? entered).filter(({ bone }) => !own.has(bone)), ...ready] }, point).joints));
        last = Math.max(last, second);
      }
    }
    if (last < release) poses.set(release, rest);
    // Without a return the fingers stay as the last note leaves them.
    if (returnEnd !== undefined) poses.set(start + returnEnd, {});
    const times: readonly number[] = [...poses.keys()].sort((a, b) => a - b);
    const track = poseKeys({ instants: times.map((filmSecond, i) => ({ name: `${i}`, filmSecond })) },
      { frame: "entry", channels: [`${side}Hand`], keys: times.map((second, i) => ({ time: `${i}`, stop: true, posture: {
        root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, limbs: {}, joints: poses.get(second)!,
      } })) }, entry.root, entered, chain, Sampling.prepareMinimumJerk());
    // Detect division overflow in digit rate computation.
    if (!track || [...track.rates.values()].some((rate) => Math.abs(rate) === Infinity))
      return motionFailure("motion.hand", "timing", action, "notes with time to come to them",
        "The finger has no representable way between its notes.", [action, side]);
    tracks.push(track);
  }
  const [first, ...others] = tracks;
  return first ? { success: true, value: joinDigitTracks(first, ...others) }
    : motionFailure("motion.hand", "reference", side, "measured fingers", "The playing hand has no fingers.", [action, side]);
}
