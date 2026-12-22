import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGripArrangement } from "../human-custody/IGripArrangement";
import { handSurface } from "../human-hand/handSurface";
import { layHand } from "../human-hand/layHand";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { handSite } from "./handSite";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { targetMount } from "./targetMount";

interface IReachFace {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}

const ORIGIN: Vector = V.create(0, 0, 0);
const UP: Vector = V.create(0, 1, 0);
/** Half a turn about the surface's tangent sets one surface against another. */
const OPPOSED: Frame["rotation"] = { x: 0, y: 0, z: 1, w: 0 };

const about = (axis: Vector): IBodyFreedom.IMotion => ({ type: "turn", axis, point: ORIGIN, least: -180, most: 180 });

/**
 * Prepare the way of a hand, or of a prop in it, to a region of the performer's
 * own face and back.
 *
 * A surface lies against the region and may turn on it. A fingertip touches a
 * point and comes from any side. A vessel or a tool touches a point too, but
 * stays as upright as the hand carried it and turns only about the vertical.
 */
export function prepareReachFace(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachFace" }>["props"],
): IAutoMovieResult<IReachFace, IAutoMovieCompilerFinding, null> {
  const { performer, action, entry: start, interval: { end } } = row;
  const { side, region, surface, prop } = props;
  const hand = `${side}Hand` as const;
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const arrival: number | undefined = times.get(props.start);
  const release: number | undefined = props.end === undefined ? end : times.get(props.end);
  if (arrival === undefined || release === undefined || start >= arrival || arrival > release || release > end)
    return motionFailure("motion.reach", "timing", props.start, "ordered approach, dwell and release instants",
      "The face reach clock is incomplete or reversed.", [action, side]);
  const rig = context.rigs.get(performer);
  const owner: Reader.ISubject | undefined = context.base(performer, { filmSecond: arrival });
  if (!rig || !owner?.bones) return motionFailure("motion.reach", "reference", performer, "a posed performer at arrival",
    "The performer has no posed base for the face reach.", [action, side]);
  const regionOf = (actor: Reader.ISubject): Frame | null | undefined => {
    const local = actor.bones && rigSite(rig, actor.bones, region);
    return local && Rigid.prepareCompose(actor.root)(local);
  };
  const face: Frame | null | undefined = regionOf(owner);
  if (!face) return motionFailure("motion.reach", "reference", region, "a measured face region on the performer",
    "The target face region is absent from this rig.", [action, "region"]);

  /** What touches the face, in the hand bone, and how it lies there. */
  let material: Frame;
  let arrangement: IGripArrangement;
  /** Whether the thing keeps its attitude in the world while the head moves. */
  let upright: boolean = false;
  if (prop !== undefined) {
    const custody = context.custody?.find((item) => item.prop === prop && item.carrier === performer &&
      item.bone === hand && !item.moving && item.interval.start <= start && item.interval.end >= end);
    if (!custody) return motionFailure("motion.reach", "reference", prop, "a prop held by the reaching hand",
      "The hand does not hold the named prop during the face reach.", [action, "prop"]);
    const affordances = context.props.participants?.get(prop)?.affordances;
    const directed = affordances?.filter(({ direction }) => direction !== undefined);
    const candidates = props.site !== undefined ? affordances?.filter(({ id }) => id === props.site)
      : directed?.length ? directed : affordances?.filter(({ kind }) => kind === "surface");
    if (props.site === undefined && candidates && candidates.length > 1)
      return motionFailure("motion.reach", "reference", prop, "one working site",
        "Several affordances can meet the region. Specify the working site.", [action, "site"]);
    const site: string | undefined = props.site ?? candidates?.[0]?.id;
    const working: Frame | undefined = site === undefined ? undefined : context.props.sites.get(prop)?.get(site);
    const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
    if (!grip || grip.bone !== hand || !working)
      return motionFailure("motion.reach", "reference", prop, "a held prop with a measured working site",
        "The held prop lacks a declared working site.", [action, "prop"]);
    if (props.oppose || candidates?.[0]?.direction === "normal") {
      // A screen or a mirror stands upright before the face where both have an upright.
      const out: Vector = Q.rotateVector(working.rotation, UP), way: Vector = Q.rotateVector(face.rotation, UP);
      const stands: boolean = V.length(V.cross(out, UP)) > 0 && V.length(V.cross(way, UP)) > 0;
      const rotation = stands ? Q.multiply(Q.inverse(face.rotation),
        Q.multiply(Rotation.aimPlane(out, UP, V.scale(way, -1), UP, 0), working.rotation)) : OPPOSED;
      arrangement = { socket: { position: ORIGIN, rotation }, motions: [about(UP)] };
    } else {
      upright = true;
      const entered = context.base(performer, { filmSecond: start, side: start > 0 ? "left" : "right" });
      const wrist = entered?.bones?.[Index[hand]];
      if (!entered || !wrist) return motionFailure("motion.reach", "reference", performer, "a posed wrist at departure",
        "The hand has no attitude in which it carries the prop.", [action, side]);
      const carried = Q.multiply(Q.multiply(entered.root.rotation, wrist.worldRotation),
        Q.multiply(grip.frame.rotation, Q.multiply(custody.frame.rotation, working.rotation)));
      // The rim of a vessel is level, whichever way the hand hung before.
      const level = candidates?.[0]?.kind === "surface"
        ? Rotation.prepareShortestArcFrom(Q.rotateVector(carried, UP))(UP) : Q.identity();
      arrangement = { socket: { position: ORIGIN, rotation: Q.multiply(level, carried) }, motions: [about(UP)] };
    }
    let held: Frame = custody.frame;
    if (context.regrip) {
      const contact: Frame = upright ? { position: face.position, rotation: Q.identity() } : face;
      const taken = context.regrip(custody, owner, [{ time: arrival,
        pose: Rigid.prepareParent(working)(Rigid.prepareCompose(contact)(arrangement.socket)) }]);
      if (!taken.success) return taken;
      held = taken.value.frame;
    }
    material = Rigid.prepareCompose(Rigid.prepareCompose(grip.frame)(held))(working);
  } else {
    const name: string = handSite(side, surface);
    const measured: Frame | null = handSurface(rig, owner, side, surface);
    if (!measured) return motionFailure("motion.reach", "reference", name, "a measured hand surface",
      "The face reach lacks its hand surface.", [action, side]);
    material = measured;
    const point: boolean = !props.oppose && rig.sites.get(name)?.bone !== hand;
    arrangement = { socket: { position: ORIGIN, rotation: OPPOSED },
      motions: point ? [about(V.create(1, 0, 0)), about(UP), about(V.create(0, 0, 1))] : [about(UP)] };
  }

  const contactOf = (at: Frame): Frame => upright ? { position: at.position, rotation: Q.identity() } : at;
  // A screen that stands upright is not turned for the ease of the arm.
  const laid = layHand({ context, rig, owner, side, surface: material, arrangements: [arrangement],
    keys: prop !== undefined && !upright ? [] : [{ time: arrival, pose: contactOf(face) }] });
  const visit = prepareHandVisit({
    context, row, side, start, arrival, release, back: release < end ? end : null, held: prop,
    contact: () => material.position, free: () => ({ share: 1, motions: laid.free }),
    on: (instant) => targetMount(context, { type: "site", site: region }, instant, performer),
    place(_instant, actor) {
      const at = regionOf(actor);
      return at ? Rigid.prepareCompose(contactOf(at))(laid.hand) : null;
    },
  });
  if (!visit.success) return visit;
  const contacts: Reader.IContact[] = props.bearing && prop === undefined && arrival < release ? [{
    performer, action, part: hand, kind: "bear", load: 0, counterpart: null,
    ...(surface === "palm" ? { region: side === "left" ? "palmLeft" as const : "palmRight" as const } : {}),
    start: arrival, end: release,
    support: { kind: "person", subject: performer, type: "region", region },
  }] : [];
  return { success: true, value: { arm: visit.value, contacts } };
}
