import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieMotionFrameTargetRoot as Root,
  IAutoMovieMotionFrameTargetSite as Site,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { DriveStation } from "../human-drive/DriveStation";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { goalFrame } from "../human-goals/goalFrame";
import { supportSite } from "../human-support/supportSite";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import type { RideRoot } from "./RideRoot";
import type { RideState } from "./RideState";
import { prepareBikeTransfer } from "./prepareBikeTransfer";
import { rideFoot } from "./rideFoot";
import { rideMeets } from "./rideMeets";
import { rideStation } from "./rideStation";
import { saddleSocket } from "./saddleSocket";

export function prepareRideSpan(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  { row, parts }: IHumanAction,
  owner: Reader.ISubject,
  riders: ReadonlySet<string>,
  prior: readonly Reader.IContact[],
  contacts: Reader.IContact[],
  goals: IGoalTrack[],
  consumed: Set<IHumanAction.Part>,
  mounted?: Extract<IHumanAction.Part, { type: "ride" }>["props"],
  release?: Reader.ISubject,
): Result<RideRoot, Finding, null> {
  const { performer, action, interval: { start, end } } = row;
  const fail = (kind: string, field: string, reason: string) =>
    motionFailure(
      "motion.ride",
      kind,
      action,
      "a measured, independently carried posture",
      reason,
      [performer, action, field],
    );
  const bases = parts.filter((
    item,
  ): item is Extract<IHumanAction.Part, { type: "ride" | "stand" }> =>
    item.type === "ride" || item.type === "stand");
  const part = bases[0];
  if (!part || bases.length !== 1)
    return fail("conflict", "base", "Two parts control the ride.");
  if (part.type === "ride" && part.props.transfer) {
    if (part.props.posture !== "seat" || part.props.average || part.props.share !== 0 ||
        part.props.attitude || riders.has(part.props.site.entity ?? ""))
      return fail("conflict", "transfer", "A stopped transfer needs an independent, upright seat.");
    const result = prepareBikeTransfer(
      snapshot,
      context,
      row,
      owner,
      part,
      contacts,
      goals,
      release,
    );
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
  if (posture === "hang")
    return fail("service", "posture", "Suspension needs a grip-supported body solve.");
  // At spawn a named seat and both stretchers establish the crew's
  // placement. A continuation must already have reached all three sites.
  const initialSeat = posture === "seat" && props?.site.type === "site" &&
    feet !== undefined && feet.left.entity === props.site.entity && feet.right.entity === props.site.entity &&
    start === snapshot.timing.interval.start && prior.length === 0 &&
    (snapshot.timing.entities?.some((item) => item.performer === props.site.entity && item.clock.route?.rowing) ||
      (props.site.entity !== undefined &&
        context.props.drives?.has(props.site.entity)));
  if (row.entryBase !== (standing ? "standing" : "seated"))
    return fail("base", "posture", "The previous action did not establish the requested support.");
  if (props && (props.average || (props.attitude ?? 0) !== 0 ||
      (props.share !== 0 &&
        !(props.share === undefined &&
        (posture === "astride" ||
        posture === "seat") &&
        feet))))
    return fail("service", "share", "The requested balance or averaging law has no prepared motion.");
  if (part.type === "stand" && part.props.sway !== 0)
    return fail("service", "sway", "A moving stance needs an explicit rigid stance or a measured sway law.");
  const rig = context.rigs.get(performer);
  const bones = owner.bones;
  if (!rig || !bones)
    return fail("reference", "rig", "The entry has no measured body.");
  const entered = prior.filter((item) => item.kind === "plant" &&
    (item.part === "leftFoot" || item.part === "rightFoot"));
  let site: Site | Root;
  if (part.type === "stand") {
    const id = part.props.on;
    const points = new Set(
      entered.map(({ support }) =>
        support.kind === "prop" ? support.point : undefined,
      ),
    );
    const initial = start === snapshot.timing.interval.start &&
      !prior.length &&
      part.props.deck !== undefined;
    if (!initial && (entered.length !== 2 || entered[0]!.part === entered[1]!.part ||
        entered.some(({ support }) => support.kind !== "prop" || support.subject !== id) || points.size !== 1 ||
        (part.props.deck !== undefined && !points.has(part.props.deck))))
      return fail("contact", "on", "Both feet must enter on the same deck.");
    const point = part.props.deck ?? points.values().next().value;
    if (id && point === undefined && context.props.drives?.has(id))
      return fail("reference", "on", "A driven deck needs its entered material site.");
    site =
      point === undefined ? { type: "root", entity: id } : { type: "site", entity: id, site: point };
  } else site = part.props.site;
  const id = site.entity;
  if (id === undefined || riders.has(id))
    return fail("reference", "site", "The support depends on a rider.");
  const carrier = rideStation(snapshot, context, site);
  if (!carrier)
    return fail("service", "site", "The carrier has no independent station and velocity.");
  const support: Reader.IContact["support"] = {
    kind: "prop",
    subject: id,
    point: site.type === "site" ? site.site : undefined,
  };
  const instant: Reader.IInstant = { filmSecond: start, side: "right" };
  let read: DriveStation = carrier;
  if (standing && feet) {
    const left = rideStation(snapshot, context, feet.left);
    const right = rideStation(snapshot, context, feet.right);
    if (!left || !right)
      return fail("reference", "feet", "The two foot stations need independent velocities.");
    const midpoint = (a: Vector, b: Vector): Vector => V.add(
      V.scale(a, 0.5),
      V.scale(b, 0.5),
    );
    read = (time) => {
      const base = carrier(time), a = left(time), b = right(time);
      if (!base || !a || !b) return undefined;
      return { root: { position: midpoint(a.root.position, b.root.position), rotation: base.root.rotation },
        velocity: a.velocity && b.velocity && midpoint(a.velocity, b.velocity), angularVelocity: base.angularVelocity };
    };
  }
  const initial: RideState | undefined = read(instant);
  if (!initial)
    return fail("reference", "site", "The carrying station is unavailable at entry.");
  const checks: ((time: Reader.IInstant, root: Frame) => boolean)[] = [];
  if (!standing) {
    const seat = saddleSocket(
      rig,
      bones,
      mounted && site.type === "site"
        ? context.rigs.get(id)?.saddleDepths?.get(site.site)
        : undefined,
    );
    if (!seat)
      return fail("reference", "seat", "The pelvis has no measured seat socket.");
    let seatSupport: Reader.IContact["support"] = support;
    const material = prior.find((c) => c.kind === "seat" && c.part === "seat" && c.support.kind === "prop" &&
      c.support.subject === id && (site.type !== "site" || c.support.point === site.site))?.material;
    const receiving = (frame: Frame): Frame => material
      ? {
          rotation: frame.rotation,
          position: Rigid.preparePoint(frame)(material.point),
        }
      : frame;
    if (site.type === "site") {
      if (initialSeat) {
        const rotation = owner.root.rotation;
        const position = V.subtract(
          initial.root.position,
          Q.rotateVector(rotation, seat.position),
        );
        owner = { ...owner, root: { position, rotation } };
      }
      if (
        !rideMeets(Rigid.prepareCompose(owner.root)(seat), receiving(initial.root))
      )
        return fail("contact", "seat", "The pelvis has not reached the moving seat.");
    } else {
      const held = prior.find((c) => c.kind === "seat" && c.part === "seat" &&
        c.support.kind === "prop" && c.support.subject === id);
      if (held?.support.kind !== "prop")
        return fail("contact", "seat", "A root ride requires an entered seat on that carrier.");
      seatSupport = held.support;
      if (held.support.point !== undefined) {
        const target: Site = {
          type: "site",
          site: held.support.point,
          entity: id,
        };
        const matches = (time: Reader.IInstant, root: Frame): boolean => {
          const result = goalFrame(context, target, time, owner);
          return result.success &&
            rideMeets(Rigid.prepareCompose(root)(seat), receiving(result.value));
        };
        if (!matches(instant, owner.root))
          return fail("contact", "seat", "The entered seat misses the pelvis.");
        checks.push(matches);
      }
    }
    contacts.push({
      performer,
      action,
      start,
      end,
      part: "seat",
      kind: "seat",
      support: seatSupport,
      material,
      counterpart: initialSeat ? id : null,
    });
  }
  const plants = parts.filter(
    (item): item is Plant => item.type === "footPlant",
  );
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
    if (target && (target.entity === undefined || riders.has(target.entity) ||
        (posture === "astride" && target.entity !== id)))
      return fail("reference", side, "The rest must be independent and a rigid peg must share its saddle.");
    const previous = entered.find((item) => item.part === side + "Foot");
    if (!target && !standing && (posture !== "seat" || !previous)) continue;
    if (!target && !standing && previous?.support.kind !== "ground")
      return fail("service", side, "An inherited moving rest needs its own target.");
    const socket = previous?.socket;
    const ball = socket === "ball" ||
      (typeof socket === "object" &&
      socket.type === "named" &&
      socket.name === "ball");
    const name: string = supportSite({
      type: "foot",
      side,
      point: plant?.props.point ?? ((mounted && rig.human) || ball ? "ball" : undefined),
    })!;
    const result = rideFoot(
      context,
      row,
      owner,
      rig,
      side,
      name,
      target,
      target
        ? { kind: "prop", subject: target.entity!, point: target.site }
        : standing
          ? support
          : previous!.support,
      (initialSeat || mounted) && target
        ? "seated"
        : target
          ? posture === "astride"
            ? "rigid"
            : "live"
          : standing
            ? "plane"
            : "ground",
      contacts,
      goals,
      checks,
      standing ? initial.root : undefined,
    );
    if (!result.success) return result;
  }
  if (posture === "astride") {
    const points: Set<string> = new Set();
    for (const thigh of ["leftUpperLeg", "rightUpperLeg"] as const) {
      const region = thigh === "leftUpperLeg"
        ? "thighInnerLeft"
        : "thighInnerRight";
      const flank = prior.find((item) => item.kind === "bear" && item.part === thigh &&
        item.support.kind === "prop" && item.support.subject === id);
      const point = flank?.support.kind === "prop"
        ? flank.support.point
        : undefined;
      const local = rigSite(rig, bones, region);
      if (
        !flank ||
        !point ||
        points.has(point) ||
        !local ||
        rig.sites.get(region)?.bone !== thigh
      )
        return fail("reference", region, "An astride ride needs measured inner thighs on distinct flank sites.");
      points.add(point);
      const target: Site = { type: "site", site: point, entity: id };
      const matches = (time: Reader.IInstant, root: Frame): boolean => {
        const result = goalFrame(context, target, time, owner);
        return result.success &&
          rideMeets(Rigid.prepareCompose(root)(local), result.value);
      };
      if (!matches(instant, owner.root))
        return fail("contact", region, "The entered thigh misses its flank.");
      checks.push(matches);
      contacts.push({
        performer,
        action,
        start,
        end,
        part: thigh,
        region,
        kind: "bear",
        support: flank.support,
        counterpart: null,
      });
    }
  }
  consumed.add(part);
  // Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98
  // and unittest/frames.cpp:153-180. Preserve the entered placement in the
  // station, then shift the station velocity to the rider's origin.
  const local: Frame = Rigid.prepareRelative(initial.root)(owner.root);
  const bars = context.handlebars?.get(row);
  const legs = posture === "astride"
    ? owner.motion?.pose.joints.filter(({ bone }) =>
        /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(bone),
      )
    : undefined;
  return { success: true, value(time) {
    const station = read(time);
    if (!station)
      return fail("reference", "site", "The live station disappeared.");
    const root: Frame = Rigid.prepareCompose(station.root)(local);
    if (!checks.every((check) => check(time, root)))
      return fail("contact", "support", "The rigid ride has lost a seat, peg or flank contact.");
    const { velocity, angularVelocity } = station;
    const arm: Vector = V.subtract(root.position, station.root.position);
    const linear = velocity && angularVelocity && V.add(velocity, V.cross(angularVelocity, arm));
    if (
      !(V.length(root.position) <= Number.MAX_VALUE && (!linear || V.length(linear) <= Number.MAX_VALUE))
    )
      return fail("range", "site", "The carried position or velocity exceeds the representable range.");
    return { success: true, value: { root, angularVelocity, velocity: linear, legs, trunk: bars?.at(time.filmSecond) } };
  } };
}

type Plant = Extract<IHumanAction.Part, { type: "footPlant" }>;
