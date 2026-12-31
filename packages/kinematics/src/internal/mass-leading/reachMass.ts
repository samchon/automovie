import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { placesOfHold } from "../contact-resting/placesOfHold";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
import { movesLink } from "../frame-owners/movesLink";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassReader } from "./IMassReader";
import { prepareMassInputs } from "./prepareMassInputs";
import { prepareMassReaders } from "./prepareMassReaders";
import type { supportAnchor } from "./supportAnchor";

/** A frame at rest in its own axes. */
const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Bound where a common mass can be by what the joints between the root and each contact can span.
 *
 * No pose brings the first joint of a chain further from the last one than the chain is long, or
 * nearer than it folds. The
 * root has the attitude, and the mass lies over it, as in the movement so far. A contact that holds
 * the attitude of its link places the last joint, and one that leaves it free only the place of
 * contact. A joint that slides moves its own centre, so there the chain begins at the root itself.
 *
 * A support that follows through its own joints contributes the reach of those joints
 * from its root. Its current tip is only one of the possible places of contact.
 *
 * Contacts that no pose serves together are told where that pose is solved.
 *
 * @param up Unit direction against the weight. A contact that is free along it bounds nothing.
 */
export function reachMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed, phases }: Pick<IMassGroup, "body" | "isLed" | "phases">,
  { bodies, contacts, interval }: IMassGroup.IPhase,
  up: IAutoMovieVector3,
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(
    timed,
    pieces,
  ),
  inputs: ReturnType<typeof prepareMassInputs> = prepareMassInputs(timed, pieces),
): IAutoMovieStagingResult<readonly AutoMovieKinematicsMassMovement.IReach[]> {
  const { passes, staging } = timed;
  if (!isLed) return { success: true, value: [] };
  type Support = NonNullable<ReturnType<typeof supportAnchor>["value"]>;
  const supports: { readonly support: Support; readonly relation: number }[] = [];
  for (const { at: { relation } } of contacts) {
    const support = inputs.anchor(
      timed,
      body,
      relation,
      phases[0]!.interval.start,
    );
    if (!support.success) return support;
    if (support.value) supports.push({ support: support.value, relation });
  }
  if (supports.length === 0) return { success: true, value: [] };
  const readBodies: IMassReader<IMassReader.IMoved> = (massOf.moved ?? massOf)(bodies);
  const seconds: readonly number[] = secondsWithin(
    interval,
    bendsOf(
      staging,
      inputs.byBody(),
      [
        ...bodies,
        ...supports.flatMap(({ support }) => bodiesOfFrame(support.anchor)),
      ],
      body,
      interval,
    ),
  );
  const { rig } = staging.bodies[body]!;
  const pins = new Map<number, Support[]>();
  if (supports.length > 1)
    for (const { support } of supports) {
      if (support.separation !== 0 || support.own.link === 0) continue;
      const link = rig.links[support.own.link]!;
      if (link.parent === 0) continue;
      const under = pins.get(link.parent);
      if (under) under.push(support);
      else pins.set(link.parent, [support]);
    }
  const reaches: AutoMovieKinematicsMassMovement.IReach[] = [];
  for (const { support, relation } of supports) {
    let open: boolean = false;
    let over: boolean = true;
    let chain: IChain = chainOf(support);
    let added: number = 0;
    let base: Support = support;
    const { anchor } = support;
    if (anchor.type === "fixed" && anchor.body >= 0) {
      const bearer = staging.bodies[anchor.body]!;
      const may = timed.reads.statements[relation]!.may.find(
        (one) => one.body === anchor.body,
      );
      if (
        may?.coordinates.some((one) => movesLink(bearer.rig, one, anchor.link))
      ) {
        // A free base gives no fixed endpoint for this chain. Nor can we
        // project an open displacement through an as yet unknown rotation.
        if ((!bearer.fixed &&
          may.root) || support.separation === null)
          continue;
        const other = reachBetween(bearer.rig, anchor, {
          link: 0,
          transform: STILL,
        });
        if (!other.success) return other;
        added = other.value.most + support.separation;
        // The attitude at the tip of a bearer that still follows is not known yet.
        chain = { ...chain, from: support.own, last: null };
        base = {
          ...support,
          frames: [{ ...anchor, link: 0, transform: STILL, site: -1 }],
          read: ([placed]) => ({
            position: placed!.at.position,
            velocity: placed!.velocity.linear,
            rotation: null,
            angular: placed!.velocity.angular,
            open: [],
            holds: () => true,
          }),
        };
      }
    }
    let pinned: IAutoMovieVector3 | undefined;
    if (base === support && !support.turns && support.separation === 0 && pins.has(support.own.link)) {
      const placed = chainOf({ ...support, turns: true });
      if (placed.last) {
        const pair = pinBetween(support, pins.get(support.own.link)!);
        if (pair) {
          chain = { ...placed, last: null };
          pinned = pair.centre;
          added = pair.radius;
        }
      }
    }
    if (!pinned && base === support && !support.turns && support.separation === 0) {
      const arc = jointArc(support, relation);
      if (arc) {
        chain = arc.chain;
        added = arc.radius;
      }
    }
    const reach = reachBetween(rig, chain.from, chain.to);
    if (!reach.success) return reach;
    const middle: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "place",
      seconds,
      read: (second, side) =>
        readMiddle(base, chain, pinned, second, side, (isHeld, isOver) => {
          open ||= !isHeld;
          over &&= isOver;
        }),
      tolerance: staging.staging.tolerance.distance,
      name: "The place of a mass over its contact",
      tell: passes.tell,
    });
    if (!middle.success) return middle;
    if (open) continue;
    const folded: number = reach.value.least - added;
    const bars = !pinned && added === 0 && base === support && over && support.separation !== null
      ? rigidBars(staging.bodies[body]!.rig, chain)
      : null;
    const hinge = bars ? rig.rig.joints![rig.links[chain.from.link]!.joint]!.motion : null;
    const axis = hinge?.type === "axes" ? hinge.axes[0] : undefined;
    reaches.push({
      branch: chain.branch,
      middle: middle.value,
      span: reach.value.most + added,
      ...(bars ? { bars } : {}),
      ...(axis?.speed !== undefined && { bendSpeed: axis.speed }),
      ...(axis?.acceleration !== undefined && { bendAcceleration: axis.acceleration }),
      ...(over && folded > 0 ? { folded } : {}),
      fixed: support.separation !== null,
    });
  }
  return { success: true, value: reaches };

  /**
   * Two fixed pins at full extension put their common joint on the line between them.
   * The preceding joint then turns on a circle around that line. Its radius, rather
   * than the distance to the first pin, extends the reach of the rest of the chain.
   */
  function pinBetween(
    first: Support,
    children: readonly Support[],
  ): { readonly centre: IAutoMovieVector3; readonly radius: number } | null {
    const V = AutoMovieGeometryVector3;
    const still = (pin: Support): boolean =>
      liveBodiesOfFrame(pin.anchor, timed.schedule.seconds, interval.start).length === 0;
    if (!still(first)) return null;
    const from = first.own.transform.position;
    for (const child of children) {
      const link = rig.links[child.own.link]!;
      if (!still(child) || rig.coordinates.slice(link.first, link.first + link.count)
        .some(({ motion }) => motion === "slide"))
        continue;
      const arm = V.subtract(rig.rig.joints![link.joint]!.frame.position, from);
      const length = V.length(arm);
      if (length === 0) continue;
      const axis = V.scale(arm, 1 / length);
      const along = -V.dot(from, axis);
      if (along === 0) continue;
      const other = V.length(child.own.transform.position);
      const total = length + other;
      const held = frameMotion(timed, pieces, [first.anchor, child.anchor], interval.start, "right");
      if (!held.success) continue;
      const one = held.value[0]!.at.position;
      const two = held.value[1]!.at.position;
      const apart = V.distance(one, two);
      if (Math.abs(apart - total) > Number.EPSILON * (total + V.length(one) + V.length(two)))
        continue;
      // If rounding leaves slack, the joint can be off its interpolated place by
      // sqrt(length * other * (1 - (apart / total)^2)), by the cosine rule.
      const slack = Math.max(0, total - apart) * (total + apart);
      const extra = Math.abs(along / total) * Math.sqrt(slack * other / length);
      const radius = V.length(V.addScaled(from, axis, along)) + extra;
      if (radius < V.length(from))
        return { centre: V.addScaled(one, V.subtract(two, one), along / total), radius };
    }
    return null;
  }

  /**
   * A bounded turn about one axis sweeps the last joint along a circular arc.
   * Up to a half turn, its chord is a diameter of the smallest enclosing ball.
   * On the axis the joint stays fixed even though the contact can turn.
   */
  function jointArc(support: Support, relation: number): { chain: IChain; radius: number } | null {
    const { statement, frames } = staging.statements[relation]!;
    if (statement.type !== "relation" || statement.meet !== "frames") return null;
    const hold = placesOfHold(staging, relation);
    const axes = ["turnX", "turnY", "turnZ"] as const;
    let turn: ReturnType<typeof AutoMovieGeometryQuaternion.prepareAxisAngle> | undefined;
    let least = 0;
    let most = 0;
    for (const name of axes) {
      const rule = hold[name];
      if (!rule || (rule.type === "held" && rule.value === 0)) continue;
      if (turn || rule.type !== "bounded" || typeof rule.least !== "number" ||
        typeof rule.most !== "number" || rule.most < rule.least || rule.most - rule.least > 180)
        return null;
      turn = AutoMovieGeometryQuaternion.prepareAxisAngle({
        x: Number(name === "turnX"), y: Number(name === "turnY"), z: Number(name === "turnZ"),
      });
      const sign = frames[0] === support.own ? -1 : 1;
      least = sign * rule.least;
      most = sign * rule.most;
    }
    if (!turn) return null;
    const placed = chainOf({ ...support, turns: true });
    if (!placed.last) return null;
    const V = AutoMovieGeometryVector3;
    const Q = AutoMovieGeometryQuaternion;
    const local = Q.rotateVector(Q.inverse(support.own.transform.rotation), placed.last);
    const a = Q.rotateVector(turn(least), local);
    const b = Q.rotateVector(turn(most), local);
    const radius = V.distance(a, b) / 2;
    return {
      chain: { ...placed, last: null, pivot: V.scale(V.add(a, b), 0.5) },
      radius: radius <= Number.EPSILON * V.length(local) ? 0 : radius,
    };
  }

  /** The joints between the root and a contact, from their last centre to their first one. */
  function chainOf({ own, turns }: Support): IChain {
    const links: number[] = [];
    for (let link: number = own.link; link > 0; link = rig.links[link]!.parent)
      links.push(link);
    const centreOf = (link: number): IAutoMovieVector3 | null => {
      const { joint, first, count } = rig.links[link]!;
      const slides: boolean = count > 0 &&
        rig.coordinates.slice(first, first + count).some((
        { motion },
      ) => motion === "slide");
      return slides ? null : rig.rig.joints![joint]!.frame.position;
    };
    const first: number | undefined = links[links.length - 1];
    const hip: IAutoMovieVector3 | null = first === undefined
      ? null
      : centreOf(first);
    // With one joint both ends are its centre, and any other attitude of the root would be refused.
    const ankle: IAutoMovieVector3 | null = turns && links.length > 1
      ? centreOf(own.link)
      : null;
    return {
      branch: first ?? 0,
      to: hip
        ? { link: first!, transform: STILL }
        : { link: 0, transform: STILL },
      arm: hip ?? STILL.position,
      from: ankle
        ? {
            link: rig.links[own.link]!.parent,
            transform: { ...STILL, position: ankle },
          }
        : own,
      last: ankle
        ? AutoMovieGeometryVector3.scale(own.transform.position, -1)
        : null,
    };
  }

  function reachBetween(
    rig: IAutoMovieResolvedRig,
    from: IAutoMovieResolvedRig.IFixed,
    to: IAutoMovieResolvedRig.IFixed,
  ): IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> {
    return passes.boundReach({
      rig,
      from: { link: from.link, transform: from.transform },
      to,
      free: null,
      values: inputs.restValuesOf(rig),
    });
  }

  /** Where the mass is when the first joint of the chain lies at its last one. */
  function readMiddle(
    support: Support,
    { arm, last, pivot }: IChain,
    pinned: IAutoMovieVector3 | undefined,
    second: number,
    side: AutoMovieCompilerSide,
    note: (isHeld: boolean, isOver: boolean) => void,
  ): ReturnType<Parameters<typeof fitCurve>[0]["read"]> {
    const found: ReturnType<typeof readBodies> = readBodies(second, side);
    if (!found.success) return found;
    const { pose, mass } = found.value;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = pinned ? { success: true, value: [] } : frameMotion(
      timed,
      pieces,
      support.frames,
      second,
      side,
    );
    if (!placed.success) return placed;
    const { root, velocity }: IAutoMovieResolvedPose.IBody = pose.bodies.find(
      (one) => one.body === body,
    )!;
    const { add, subtract } = AutoMovieGeometryVector3;
    const { rotateVector } = AutoMovieGeometryQuaternion;
    const anchor = pinned
      ? { position: pinned, rotation: null, velocity: STILL.position, angular: STILL.position, holds: () => true }
      : support.read(placed.value);
    const begin: IAutoMovieVector3 = rotateVector(root.rotation, arm);
    const end: IAutoMovieVector3 = pivot
      ? rotateVector(placed.value[0]!.at.rotation, pivot)
      : last && anchor.rotation
        ? rotateVector(anchor.rotation, last)
        : STILL.position;
    const at: IAutoMovieVector3 = add(
      subtract(mass.centre, add(root.position, begin)),
      add(anchor.position, end),
    );
    note(
      anchor.holds(up),
      AutoMovieGeometryVector3.dot(subtract(mass.centre, at), up) > 0,
    );
    const rate: IAutoMovieVector3 = add(
      subtract(mass.velocity, speedOfPoint(velocity!, begin)),
      speedOfPoint({ linear: anchor.velocity, angular: anchor.angular }, end),
    );
    return {
      success: true,
      value: {
        values: Float64Array.of(at.x, at.y, at.z),
        rates: Float64Array.of(rate.x, rate.y, rate.z),
      },
    };
  }
}

/** Measure the two sides of a hinge directly. A span alone need not belong to two bars. */
function rigidBars(
  rig: IAutoMovieResolvedRig,
  { from, to }: IChain,
): readonly [number, number] | null {
  const hinge = rig.links[from.link]!;
  if (to.link <= 0 || hinge.parent !== to.link || hinge.count !== 1 ||
    rig.couplings.some((law) => couplingCoordinates(rig, law).includes(hinge.first)))
    return null;
  const turn = rig.coordinates[hinge.first]!;
  if (turn.motion !== "turn" || turn.by || turn.least >= turn.most) return null;
  const upper = AutoMovieGeometryVector3.length(rig.rig.joints![hinge.joint]!.frame.position);
  const lower = AutoMovieGeometryVector3.length(from.transform.position);
  return upper > 0 && lower > 0 ? [upper, lower] : null;
}

/** The part of a body whose length keeps its mass near a contact. */
interface IChain {
  /** First link on this path from the root, or the root itself. */
  readonly branch: number;

  /** The centre of its last joint, or the place of contact where the attitude there is free. */
  readonly from: IAutoMovieResolvedRig.IFixed;

  /** The centre of its first joint, or the root where that joint slides. */
  readonly to: IAutoMovieResolvedRig.IFixed;

  /** From the root to that centre, metres in the axes of the root. */
  readonly arm: IAutoMovieVector3;

  /** From the place of contact to the last joint, metres in the axes of its link, or null for the place itself. */
  readonly last: IAutoMovieVector3 | null;

  /** Centre of the last joint's allowed arc, in the bearing frame. */
  readonly pivot?: IAutoMovieVector3;
}
