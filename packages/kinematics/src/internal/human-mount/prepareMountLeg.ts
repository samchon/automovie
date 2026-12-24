import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { DriveStation } from "../human-drive/DriveStation";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { rideFoot } from "../human-ride/rideFoot";
import { rideMeets } from "../human-ride/rideMeets";
import { rideStation } from "../human-ride/rideStation";
import { supportSocket } from "../human-support/supportSocket";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IMountLeg } from "./IMountLeg";
import { mountBend } from "./mountBend";
import { mountSwing } from "./mountSwing";

export function prepareMountLeg(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  row: Reader.IAction,
  owner: Reader.ISubject,
  rig: IRig,
  carried: DriveStation,
  prior: readonly Reader.IContact[],
  { side, leave, land, lift, peg, flank }: IMountLeg,
  contacts: Reader.IContact[],
  goals: IGoalTrack[],
  footfalls: Reader.IFootfall[],
): Result<null, Finding, null> {
  const { performer, action, interval: { start, end } } = row;
  const fail = (kind: string, reason: string) => motionFailure(
    "motion.mount",
    kind,
    side,
    "one measured ground plant and an attainable rest",
    reason,
    [performer, action, side],
  );
  const part = `${side}Foot` as const;
  const upper = `${side}UpperLeg` as const;
  const limb = `${side}Leg` as const;
  const name = side === "left" ? "soleLeft" : "soleRight";
  const region = side === "left" ? "thighInnerLeft" : "thighInnerRight";
  const { bones } = owner;
  const knee = bones?.[Index[side === "left"
    ? "leftLowerLeg"
    : "rightLowerLeg"]];
  const hip = bones?.[Index[upper]];
  const sole = bones && rigSite(rig, bones, name);
  const socket = bones && supportSocket(rig, bones, part, name);
  if (
    !bones ||
    !rig.skeleton ||
    !sole ||
    !socket ||
    !knee ||
    !hip ||
    rig.sites.get(name)?.bone !== part
  )
    return fail("reference", "Missing entered leg or measured sole.");
  const plants = prior.filter((c) => c.part === part);
  const entered = plants[0];
  if (plants.length !== 1 || !entered || entered.kind !== "plant" || entered.support.kind !== "ground" ||
      (entered.region && entered.region !== name))
    return fail("contact", "The foot did not enter in a single ground plant.");
  const point = entered.socket;
  if (point !== undefined && (typeof point === "string" || point.type === "named" ||
      !(V.distance(point.type === "point" ? point.point : point, socket.position) <=
        Tolerance.FILM_SITE)))
    return fail("contact", "The entered plant uses a different foot attachment.");

  const until: number = Math.min(end, leave);
  const hold = rideFoot(
    context,
    { ...row, interval: { start, end: until } },
    owner,
    rig,
    side,
    name,
    undefined,
    entered.support,
    "ground",
    until > start ? contacts : [],
    until > start ? goals : [],
    [],
  );
  if (!hold.success || until === end) return hold;
  const rest = rideStation(snapshot, context, peg);
  const wall = flank && rideStation(snapshot, context, flank);
  const instant: Reader.IInstant = {
    filmSecond: Math.min(land, end),
    side: end <= land ? "left" : "right",
  };
  const rider = carried(instant);
  const station = rest?.(instant);
  const face = wall?.(instant);
  if (!rider || !station || !rest || (flank && !face))
    return fail("reference", "The transfer needs independently placed receiving sites.");
  const from = Rigid.prepareCompose(owner.root)(sole);
  const landed: Frame = {
    position: station.root.position,
    rotation: Q.multiply(station.root.rotation, { x: 0, y: 0, z: 1, w: 0 }),
  };
  const swing = mountSwing(from, landed, rider.root, leave, land, lift);
  if (!swing)
    return fail("range", "The swing needs a distinct apex high enough to reach the rest.");
  const enteredKnee = knee.worldPosition;
  let bend: (phase: number) => Frame["position"] = () => enteredKnee;
  if (face) {
    const thigh = rigSite(rig, bones, region);
    if (!thigh || rig.sites.get(region)?.bone !== upper)
      return fail("reference", "The upper leg lacks its own measured inner thigh.");
    const pole = mountBend(
      hip.worldPosition,
      knee.worldPosition,
      thigh,
      Rigid.prepareRelative(rider.root)(face.root),
    );
    if (!pole)
      return fail("contact", "The thigh and flank do not define a bend plane.");
    bend = pole;
  }
  const parent = Rigid.prepareParent(socket);
  function goal(time: number, root: Frame, planted: boolean): Goal {
    const { frame, phase } = swing!(time, root);
    const ankle = parent(frame);
    return {
      point: ankle.position,
      rotation: ankle.rotation,
      bend: Rigid.preparePoint(root)(bend(phase)),
      reach: "exact",
      planted,
      contact: socket!.position,
      limits: [{ contact: socket!.position, bound: Tolerance.FILM_SITE }],
    };
  }
  const fit = prepareLimbFit(rig, limb);
  if (!fit) return fail("reference", "The leg has no articulated fit.");
  const pose = owner.motion?.pose ??
    { skeleton: rig.skeleton.id, root: null, joints: [] };
  const apex: number = leave + (land - leave) / 2;
  if (apex < instant.filmSecond) {
    const middle = carried({ filmSecond: apex });
    if (!middle)
      return fail("reference", "The seat disappeared during the swing.");
    const peak = fit(
      middle.root,
      pose,
      bones,
      goal(apex, middle.root, false),
      action,
    );
    if (!peak.success) return { ...peak, value: null };
  }
  const solved = fit(
    rider.root,
    pose,
    bones,
    goal(instant.filmSecond, rider.root, end >= land),
    action,
  );
  if (!solved.success) return { ...solved, value: null };
  const foot = rigSite(rig, solved.value.bones, name);
  const thigh = face && rigSite(rig, solved.value.bones, region);
  if (end >= land) {
    const world = Rigid.prepareCompose(rider.root);
    if (
      !foot ||
      !rideMeets(world(foot), station.root) ||
      (face &&
      (!thigh ||
      !rideMeets(world(thigh), face.root)))
    )
      return fail("contact", "The fitted sole or inner thigh misses its receiving point or normal.");
    const incoming = instant.side === "left"
      ? station
      : rest({ filmSecond: land, side: "left" });
    if (!incoming?.velocity || !(V.length(incoming.velocity) <=
      Number.MAX_VALUE) ||
        !rideMeets(world(foot), incoming.root))
      return fail("contact", "The landing station has no continuous placement and incoming velocity.");
    footfalls.push({
      id: JSON.stringify([
        performer,
        action,
        row.occurrence.path,
        row.occurrence.iterations,
        "mount",
        part,
        land,
      ]),
      performer,
      foot: part,
      filmSecond: land,
      point: station.root.position,
      velocity: incoming.velocity,
    });
    contacts.push({
      performer,
      action,
      start: land,
      end,
      part,
      kind: "plant",
      counterpart: null,
      support: { kind: "prop", subject: peg.entity!, point: peg.site },
      socket: { type: "point", point: socket.position },
    });
    if (flank) contacts.push({ performer, action, start: land, end, part: upper, region, kind: "bear",
      counterpart: null, support: { kind: "prop", subject: flank.entity!, point: flank.site } });
  }
  const terminal = context.terminal;
  goals.push({ performer, action, start: leave, end, limb, at(time, actor) {
    const left = time.side === "left" || (time.side === undefined && time.filmSecond === terminal);
    const planted = time.filmSecond > land || (time.filmSecond === land && !left);
    if (planted) {
      const current = rest(time);
      const sidewall = wall?.(time);
      const world = Rigid.prepareCompose(actor.root);
      if (!current || !foot || !rideMeets(world(foot), current.root) ||
          (flank && (!sidewall || !thigh || !rideMeets(world(thigh), sidewall.root))))
        return fail("contact", "A peg or flank moved away from the seated leg.");
    }
    return { success: true, value: goal(time.filmSecond, actor.root, planted) };
  } });
  return { success: true, value: null };
}
