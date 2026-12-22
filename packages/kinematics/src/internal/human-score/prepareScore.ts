import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { targetMount } from "../human-goals/targetMount";
import { layHand } from "../human-hand/layHand";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { motionFailure } from "../motion/motionFailure";
import type { IScoreClock } from "./IScoreClock";
import { prepareScoreHand } from "./prepareScoreHand";
import { prepareScoreWay } from "./prepareScoreWay";
import { scoreStations } from "./scoreStations";
import { scoreTarget } from "./scoreTarget";

const UP = V.create(0, 1, 0);

/**
 * Prepare the ways of the hands that play a passage.
 *
 * A wrist stands over the sites that its fingers play together and does not follow
 * a key down. The fingers press on their own, on the wrists that the body has
 * reached.
 */
export function prepareScore(
  context: IGoalContext, row: Reader.IAction, score: IScoreClock,
): Result<{ arms: IGoalTrack[]; contacts: Reader.IContact[] }, Finding, null> {
  const arms: IGoalTrack[] = [], contacts: Reader.IContact[] = [];
  const { performer, action, interval: { start, end } } = row;
  const { prop, returnEnd } = score;
  const rig = context.rigs.get(performer);
  /** The instrument itself, whose keys stay where they are on it. */
  const board = (instant: Reader.IInstant): Frame | undefined => {
    const declared = context.declarations.get(prop);
    return declared?.fixed && !context.props.drives?.has(prop) ? declared.frame : context.props.carrier?.(prop, undefined, instant);
  };
  for (const side of ["left", "right"] as const) {
    const notes = score.contacts.filter((key) => key.side === side && start + key.touch <= end);
    const first = notes[0];
    if (!first) continue;
    const opening: Reader.IInstant = { filmSecond: start + Math.min(...notes.map(({ touch }) => touch)) };
    const owner: Reader.ISubject | undefined = context.base(performer, opening);
    if (!rig || !owner) return motionFailure("motion.hand", "reference", performer, "a posed player",
      "The player has no body at the first note.", [action, side]);
    const hand = prepareScoreHand(rig, side, notes);
    if (!hand.success) return hand;
    // A site is where it is before anyone presses it, so its own travel does not move the wrist.
    const sites = new Map<IScoreClock.IContact, Frame>();
    const worlds = new Map<IScoreClock.IContact, Frame>();
    const known = new Map<string, IScoreClock.IContact>();
    for (const key of notes) {
      const id: string = `${key.site}/${key.fretSite ?? ""}`;
      const same = known.get(id);
      if (same) {
        sites.set(key, sites.get(same)!);
        continue;
      }
      const instant: Reader.IInstant = { filmSecond: start + key.touch };
      const target = scoreTarget(context, prop, key, instant, owner);
      if (!target.success) return target;
      const root: Frame | undefined = board(instant);
      if (!root) return motionFailure("motion.hand", "reference", prop, "a placed instrument",
        "The instrument has no place at a note.", [action, side]);
      known.set(id, key);
      worlds.set(key, target.value);
      sites.set(key, Rigid.prepareRelative(root)(target.value));
    }
    const { tips, out } = hand.value;
    // The hand lies along the surface, turned to where the arm is at ease over the first site.
    const met: Frame = worlds.get(first)!;
    const { hand: laid } = layHand({ context, rig, owner, side, surface: { position: tips.get(first.digit)!, rotation: out },
      keys: [{ time: start + first.touch, pose: { position: met.position,
        rotation: Rotations.aimPlane(UP, { x: 0, y: 0, z: 1 }, Q.rotateVector(met.rotation, UP), Q.rotateVector(met.rotation, { x: 0, y: 0, z: 1 }), 0) } }],
      arrangements: [{ socket: { position: V.create(0, 0, 0), rotation: Q.identity() },
        motions: [{ type: "turn", axis: UP, point: V.create(0, 0, 0), least: -180, most: 180 }] }] });
    const stations = scoreStations(notes);
    const way = prepareScoreWay(stations, hand.value, laid.rotation, (key) => sites.get(key)!);
    const axis = Q.rotateVector(out, UP);
    const at = ({ filmSecond }: Reader.IInstant) => way(filmSecond - start);
    const visit = prepareHandVisit({
      context, row, side,
      start: start + score.start, arrival: start + stations[0]!.from,
      release: Math.min(end, start + stations.at(-1)!.to),
      back: returnEnd === undefined || start + stations.at(-1)!.to >= end ? null : start + returnEnd,
      stops: stations.flatMap(({ from, to }) => from === to ? [start + from] : [start + from, start + to]).filter((time) => time <= end),
      contact: (instant) => at(instant).point,
      free(instant) {
        const { loose, point } = at(instant);
        return { share: loose, motions: [{ type: "turn", axis, point, least: -180, most: 180 }] };
      },
      on: (instant) => targetMount(context, { type: "site", entity: prop, site: first.site }, instant, performer),
      place(instant) {
        const root: Frame | undefined = board(instant);
        return root ? Rigid.prepareCompose(root)(at(instant).frame) : null;
      },
    });
    if (!visit.success) return visit;
    arms.push(visit.value);
    for (const { touch, down, lift, rest, travel, drive, digit, site } of notes) {
      const region: AutoMovieHumanoidRegion = `${digit}${side === "left" ? "Left" : "Right"}`;
      const pressed: boolean = drive === true || travel > 0;
      contacts.push({
        performer, action, start: start + (pressed ? touch : down), end: Math.min(end, start + (pressed ? rest : lift)),
        counterpart: prop, kind: "bear", load: 0, part: `${side}Hand`, region,
        support: { kind: "prop", subject: prop, point: site, carries: false },
      });
    }
  }
  return { success: true, value: { arms, contacts } };
}
