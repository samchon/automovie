import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieMotionFrameTargetRoot as Root,
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { DriveStation } from "../human-drive/DriveStation";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { supportSite } from "../human-support/supportSite";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import type { RideRoot } from "./RideRoot";
import { prepareBikeTransfer } from "./prepareBikeTransfer";
import { rideFoot } from "./rideFoot";
import { rideStation } from "./rideStation";
import { saddleSocket } from "./saddleSocket";

type Plant = Extract<IHumanAction.Part, { type: "footPlant" }>;

interface IProps {
  readonly snapshot: IPerformanceSnapshot;
  readonly context: IGoalContext;
  readonly action: IHumanAction;
  /** The rider as the span begins. */
  readonly owner: Reader.ISubject;
  readonly riders: ReadonlySet<string>;
  /** What bore the rider until the span begins. */
  readonly prior: readonly Reader.IContact[];
  readonly contacts: Reader.IContact[];
  readonly goals: IGoalTrack[];
  readonly consumed: Set<IHumanAction.Part>;
  /** The transfer that ended on this carrier. */
  readonly mounted?: Extract<IHumanAction.Part, { type: "ride" }>["props"];
  /** The hands on the handlebars as a dismount begins. */
  readonly release?: Reader.ISubject;
}

/**
 * State one span of a ride: the root on the carrier's moving frame, and the seat,
 * the thighs and the feet as contacts of it.
 *
 * The seat is where the author named it, so the pelvis is put there exactly and
 * keeps the heading it entered with. How far legs and arms reach from there is
 * for the whole body to answer.
 */
export function prepareRideSpan(input: IProps): Result<RideRoot, Finding, null> {
  const { snapshot, context, action: { row, parts }, riders, prior, contacts, goals, consumed, mounted, release } = input;
  const { owner } = input;
  const { performer, action, interval: { start, end } } = row;
  const fail = (kind: string, field: string, reason: string) =>
    motionFailure("motion.ride", kind, action, "a measured, independently carried posture", reason,
      [performer, action, field]);
  const bases = parts.filter((item): item is Extract<IHumanAction.Part, { type: "ride" | "stand" }> =>
    item.type === "ride" || item.type === "stand");
  const part = bases[0];
  if (!part || bases.length !== 1) return fail("conflict", "base", "Two parts control the ride.");
  if (part.type === "ride" && part.props.transfer) {
    if (part.props.posture !== "seat" || part.props.average || part.props.share !== 0 ||
        part.props.attitude || riders.has(part.props.site.entity ?? ""))
      return fail("conflict", "transfer", "A stopped transfer needs an independent, upright seat.");
    const ground = prior.find((item) => item.kind === "plant" && item.support.kind === "ground")?.support;
    const result = prepareBikeTransfer({ snapshot, context, row, owner, part, contacts, goals, release,
      floor: ground?.kind === "ground" ? ground.height ?? 0 : 0 });
    if (result.success) consumed.add(part);
    return result;
  }
  const props = part.type === "ride" ? part.props : undefined;
  const posture = props?.posture ?? "stand";
  const feet = props?.feet;
  const standing: boolean = posture === "stand";
  if (mounted && (!feet || posture !== "seat" || props?.site.type !== "site" ||
      mounted.site.type !== "site" || props.site.entity !== mounted.site.entity || props.site.site !== mounted.site.site ||
      (["left", "right"] as const).some((side) => mounted.feet?.[side].entity !== feet[side].entity ||
        mounted.feet?.[side].site !== feet[side].site)))
    return fail("contact", "feet", "The ride must retain the saddle and both pedals used to mount.");
  if (posture === "hang") return fail("service", "posture", "Suspension needs a grip-supported body solve.");
  if (row.entryBase !== (standing ? "standing" : "seated"))
    return fail("base", "posture", "The previous action did not establish the requested support.");
  if (props && (props.average || (props.attitude ?? 0) !== 0 ||
      (props.share !== 0 && !(props.share === undefined && (posture === "astride" || posture === "seat") && feet))))
    return fail("service", "share", "The requested balance or averaging law has no prepared motion.");
  if (part.type === "stand" && part.props.sway !== 0)
    return fail("service", "sway", "A moving stance needs an explicit rigid stance or a measured sway law.");
  const rig = context.rigs.get(performer);
  const bones = owner.bones;
  if (!rig || !bones) return fail("reference", "rig", "The entry has no measured body.");

  const spawned: boolean = start === snapshot.timing.interval.start && prior.length === 0;
  const entered = prior.filter((item) => item.kind === "plant" &&
    (item.part === "leftFoot" || item.part === "rightFoot"));
  let site: Site | Root;
  if (part.type === "stand") {
    const id = part.props.on;
    const points = new Set(entered.map(({ support }) => support.kind === "prop" ? support.point : undefined));
    if (!(spawned && part.props.deck !== undefined) && (entered.length !== 2 || entered[0]!.part === entered[1]!.part ||
        entered.some(({ support }) => support.kind !== "prop" || support.subject !== id) || points.size !== 1 ||
        (part.props.deck !== undefined && !points.has(part.props.deck))))
      return fail("contact", "on", "Both feet must enter on the same deck.");
    const point = part.props.deck ?? points.values().next().value;
    if (id && point === undefined && context.props.drives?.has(id))
      return fail("reference", "on", "A driven deck needs its entered material site.");
    site = point === undefined ? { type: "root", entity: id } : { type: "site", entity: id, site: point };
  } else site = part.props.site;
  const id = site.entity;
  if (id === undefined || riders.has(id)) return fail("reference", "site", "The support depends on a rider.");
  const saddle = standing ? undefined : prior.find((item) => item.kind === "seat" && item.part === "seat" &&
    item.support.kind === "prop" && item.support.subject === id && (site.type !== "site" || item.support.point === site.site));
  const held = saddle?.support.kind === "prop" ? saddle.support.point : undefined;
  if (!standing && site.type === "root" && !saddle)
    return fail("contact", "seat", "A root ride requires an entered seat on that carrier.");
  // A rider who names only the carrier stays on the seat already taken.
  if (site.type === "root" && held !== undefined) site = { type: "site", entity: id, site: held };
  const support: Reader.IContact["support"] = {
    kind: "prop", subject: id, point: site.type === "site" ? site.site : undefined,
  };

  const base = rideStation(snapshot, context, site);
  if (!base) return fail("service", "site", "The carrier has no independent station and velocity.");
  let station: DriveStation = base;
  if (standing && feet) {
    const left = rideStation(snapshot, context, feet.left);
    const right = rideStation(snapshot, context, feet.right);
    if (!left || !right) return fail("reference", "feet", "The two foot stations need independent velocities.");
    station = (time) => {
      const live = base(time), a = left(time), b = right(time);
      return live && a && b && { angularVelocity: live.angularVelocity,
        root: { position: V.prepareLerp(a.root.position, b.root.position)(0.5), rotation: live.root.rotation },
        velocity: a.velocity && b.velocity && V.prepareLerp(a.velocity, b.velocity)(0.5) };
    };
  }
  const initial = station({ filmSecond: start, side: "right" });
  if (!initial) return fail("reference", "site", "The carrying station is unavailable at entry.");
  const world = Rigid.prepareCompose(owner.root);
  const up: Vector = Q.rotateVector(initial.root.rotation, { x: 0, y: 1, z: 0 });
  const names = new Map((["left", "right"] as const).map((side) => {
    const plant = parts.find((item): item is Plant => item.type === "footPlant" && item.props.side === side);
    const socket = entered.find((item) => item.part === `${side}Foot`)?.socket;
    const ball: boolean = socket === "ball" || (typeof socket === "object" && socket.type === "named" && socket.name === "ball");
    return [side, supportSite({ type: "foot", side,
      point: plant?.props.point ?? ((mounted && rig.human) || ball ? "ball" : undefined) })!];
  }));

  // How far the body is moved so that what bears it lies on what carries it.
  let shift: Vector;
  if (standing) {
    const soles = (["left", "right"] as const).map((side) => rigSite(rig, bones, names.get(side)!));
    if (!soles[0] || !soles[1]) return fail("reference", "feet", "A measured sole is absent.");
    const middle: Vector = V.prepareLerp(world(soles[0]).position, world(soles[1]).position)(0.5);
    const gap: Vector = V.subtract(initial.root.position, middle);
    shift = feet ? gap : V.scale(up, V.dot(gap, up));
  } else {
    const seat = saddleSocket(rig, bones, mounted && site.type === "site"
      ? context.rigs.get(id)?.saddleDepths?.get(site.site) : undefined);
    if (!seat) return fail("reference", "seat", "The pelvis has no measured seat socket.");
    const material = saddle?.material;
    const bearing: Vector = material ? Rigid.preparePoint(initial.root)(material.point) : initial.root.position;
    shift = held === undefined && site.type === "root" ? V.create(0, 0, 0) : V.subtract(bearing, world(seat).position);
    contacts.push({ performer, action, start, end, part: "seat", kind: "seat", support: saddle?.support ?? support,
      material, counterpart: spawned ? id : null });
  }
  const placed: Frame = { position: V.add(owner.root.position, shift), rotation: owner.root.rotation };

  const plants = parts.filter((item): item is Plant => item.type === "footPlant");
  for (const side of ["left", "right"] as const) {
    const explicit = plants.filter((item) => item.props.side === side);
    const plant = explicit[0];
    if (explicit.length > 1 || (plant && (feet || posture !== "seat")))
      return fail("conflict", side, "Two contacts control the same foot.");
    let target: Site | undefined = feet?.[side];
    if (plant) {
      const p = plant.props;
      const release = row.instants.find((i) => i.name === p.end)?.filmSecond;
      if (p.target?.type !== "site" || p.track !== "live" || p.fall !== 0 || p.press || p.turns?.length ||
          (p.freedom && p.freedom.type !== "fixed") ||
          row.instants.find((i) => i.name === p.start)?.filmSecond !== start ||
          release === undefined || release < end)
        return fail("service", side, "A live pedal plant must span the ride without a rocker or release.");
      target = p.target;
      consumed.add(plant);
    }
    if (target && (target.entity === undefined || riders.has(target.entity)))
      return fail("reference", side, "The rest must be independent of the riders.");
    const previous = entered.find((item) => item.part === `${side}Foot`);
    if (!target && !standing && (posture !== "seat" || !previous)) continue;
    if (!target && !standing && previous?.support.kind !== "ground")
      return fail("service", side, "An inherited moving rest needs its own target.");
    const result = rideFoot({ context, row, owner: { ...owner, root: placed }, rig, side, name: names.get(side)!, target, posture,
      deck: standing ? station : undefined, contacts, goals,
      support: target ? { kind: "prop", subject: target.entity!, point: target.site } : standing ? support : previous!.support,
      counterpart: target && (spawned || mounted) ? target.entity! : null });
    if (!result.success) return result;
  }
  // The thighs that entered on the flanks stay there with the seat.
  if (posture === "astride") for (const thigh of ["leftUpperLeg", "rightUpperLeg"] as const) {
    const region = thigh === "leftUpperLeg" ? "thighInnerLeft" : "thighInnerRight";
    const flank = prior.find((item) => item.kind === "bear" && item.part === thigh &&
      item.support.kind === "prop" && item.support.subject === id);
    if (flank && rig.sites.get(region)?.bone === thigh)
      contacts.push({ performer, action, start, end, part: thigh, region, kind: "bear", support: flank.support, counterpart: null });
  }
  consumed.add(part);

  // Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98
  // and unittest/frames.cpp:153-180. Keep the placement in the station, then
  // shift the station velocity to the rider's origin.
  const local: Frame = Rigid.prepareRelative(initial.root)(placed);
  const bars = context.handlebars?.get(row);
  const legs = posture === "astride" ? owner.motion?.pose.joints.filter(({ bone }) =>
    /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone)) : undefined;
  return { success: true, value(time) {
    const live = station(time);
    if (!live) return fail("reference", "site", "The live station disappeared.");
    const root: Frame = Rigid.prepareCompose(live.root)(local);
    const { velocity, angularVelocity } = live;
    return { success: true, value: { root, angularVelocity, legs, trunk: bars?.at(time.filmSecond),
      velocity: velocity && angularVelocity &&
        V.add(velocity, V.cross(angularVelocity, V.subtract(root.position, live.root.position))) } };
  } };
}
