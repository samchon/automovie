import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { DriveStation } from "../human-drive/DriveStation";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { pedalTerms } from "../human-ride/pedalTerms";
import { plantedSole } from "../human-ride/plantedSole";
import { rideFoot } from "../human-ride/rideFoot";
import { rideStation } from "../human-ride/rideStation";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { arrivalVelocity } from "./arrivalVelocity";
import { mountBend } from "./mountBend";
import { mountSwing } from "./mountSwing";
import type { IMountLeg } from "./IMountLeg";

interface IProps {
  readonly snapshot: IPerformanceSnapshot;
  readonly context: IGoalContext;
  readonly row: Reader.IAction;
  readonly owner: Reader.ISubject;
  readonly rig: IRig;
  /** The rider's reference root while the seat carries it. */
  readonly carried: DriveStation;
  readonly prior: readonly Reader.IContact[];
  readonly leg: IMountLeg;
  readonly contacts: Reader.IContact[];
  readonly goals: IGoalTrack[];
  readonly footfalls: Reader.IFootfall[];
}

/**
 * Take one foot of a seated rider from the ground to its rest on the carrier.
 *
 * The sole is held on the ground, swings over its lift and is held on the rest,
 * which may move. The thigh turns with the swing until it lies on its flank.
 */
export function prepareMountLeg(props: IProps): Result<null, Finding, null> {
  const { snapshot, context, row, owner, rig, carried, prior, contacts, goals, footfalls } = props;
  const { side, leave, land, lift, peg, flank } = props.leg;
  const { performer, action, interval: { start, end } } = row;
  const fail = (kind: string, reason: string) => motionFailure("motion.mount", kind, side,
    "one measured ground plant and one placed rest", reason, [performer, action, side]);
  const part = `${side}Foot` as const;
  const upper = `${side}UpperLeg` as const;
  const name = side === "left" ? "soleLeft" : "soleRight";
  const region = side === "left" ? "thighInnerLeft" : "thighInnerRight";
  const { bones } = owner;
  const knee = bones?.[Index[`${side}LowerLeg`]];
  const hip = bones?.[Index[upper]];
  const ankle = bones?.[Index[part]];
  const socket = bones && supportSocket(rig, bones, part, name);
  if (!bones || !ankle || !socket || !knee || !hip) return fail("reference", "Missing entered leg or measured sole.");
  const plants = prior.filter((c) => c.part === part);
  const entered = plants[0];
  if (plants.length !== 1 || !entered || entered.kind !== "plant" || entered.support.kind !== "ground" ||
      (entered.region && entered.region !== name))
    return fail("contact", "The foot did not enter in a single ground plant.");

  const until: number = Math.min(end, leave);
  if (start < until) {
    const hold = rideFoot({ context, row: { ...row, interval: { start, end: until } }, owner, rig, side, name,
      support: entered.support, posture: "seat", counterpart: null, contacts, goals });
    if (!hold.success) return hold;
  }
  if (until === end) return { success: true, value: null };

  const rest = rideStation(snapshot, context, peg);
  const wall = flank && rideStation(snapshot, context, flank);
  // A cut before the landing sees the rest where it is by then.
  const instant: Reader.IInstant = { filmSecond: Math.min(land, end), side: end <= land ? "left" : "right" };
  const rider = carried(instant);
  const station = rest?.(instant);
  const face = wall?.(instant);
  if (!rider || !station || !rest || (flank && !face))
    return fail("reference", "The transfer needs independently placed receiving sites.");
  // The swing leaves from the very sole that the hold keeps on the ground.
  const from: Frame = plantedSole(entered.support, Rigid.prepareCompose(owner.root)(
    Rigid.prepareCompose(Rigid.bone(ankle))(socket))).sole;
  const landed: Frame = { position: station.root.position,
    rotation: Q.multiply(station.root.rotation, { x: 0, y: 0, z: 1, w: 0 }) };
  const swing = mountSwing(from, landed, rider.root, leave, land, lift);
  if (!swing) return fail("range", "The swing needs a distinct apex high enough to reach the rest.");
  let bend: (phase: number) => Vector = () => knee.worldPosition;
  if (face) {
    const thigh = rigSite(rig, bones, region);
    if (!thigh || rig.sites.get(region)?.bone !== upper)
      return fail("reference", "The upper leg lacks its own measured inner thigh.");
    bend = mountBend(hip.worldPosition, knee.worldPosition, thigh, Rigid.prepareRelative(rider.root)(face.root));
  }
  if (end >= land) {
    const velocity = arrivalVelocity(rest, land);
    if (!velocity) return fail("reference", "The rest has no frame before the landing.");
    footfalls.push({ id: [performer, action, ...row.occurrence.path, ...row.occurrence.iterations, "mount", part, land].join("/"),
      performer, foot: part, filmSecond: land, point: station.root.position, velocity });
    contacts.push({ performer, action, start: land, end, part, kind: "plant", counterpart: null,
      support: { kind: "prop", subject: peg.entity!, point: peg.site },
      socket: { type: "point", point: socket.position } });
    if (flank) contacts.push({ performer, action, start: land, end, part: upper, region, kind: "bear",
      counterpart: null, support: { kind: "prop", subject: flank.entity!, point: flank.site } });
  }
  const parent = Rigid.prepareParent(socket);
  const terminal = context.terminal;
  const terms = pedalTerms(rig, performer, side, peg, socket.position);
  goals.push({ performer, action, start: leave, end, limb: `${side}Leg`,
    terms: ({ filmSecond }) => filmSecond > leave ? terms(swing.phase(filmSecond)) : null,
    at(time, actor) {
      const left = time.side === "left" || (time.side === undefined && time.filmSecond === terminal);
      const planted = time.filmSecond > land || (time.filmSecond === land && !left);
      const live = planted ? rest(time)?.root : undefined;
      if (planted && !live) return fail("reference", "The rest disappeared under the foot.");
      const { frame, phase } = swing.at(time.filmSecond, actor.root, live && { position: live.position,
        rotation: Q.multiply(live.rotation, { x: 0, y: 0, z: 1, w: 0 }) });
      const ankle = parent(frame);
      return { success: true, value: { point: ankle.position, rotation: ankle.rotation,
        bend: Rigid.preparePoint(actor.root)(bend(phase)), reach: planted ? "exact" : "along", planted, contact: socket.position,
        ...(planted && { limits: [{ contact: socket.position, bound: Tolerance.FILM_SITE }] }) } };
    } });
  return { success: true, value: null };
}
