import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { layingTurn } from "../human-goals/layingTurn";
import { prepareHoldApproach } from "../human-goals/prepareHoldApproach";
import { prepareHandOpening } from "../human-hand/prepareHandOpening";
import { motionFailure } from "../motion/motionFailure";
import { bodySurface } from "./bodySurface";
import type { ICouple } from "./ICouple";
import type { ICoupleHand } from "./ICoupleHand";
import type { IPosedBody } from "./IPosedBody";
import { posedArm } from "./posedArm";

const UP: Vector = { x: 0, y: 1, z: 0 };
/** One surface lies on another with the normals opposed. */
const HALF_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 1, w: 0 };
/** Fingers lie across a limb or along it, never the other way round. */
const QUARTER: number = 90;

/**
 * Carry one hand of a coupling to its surface, keep it there and take it back.
 *
 * The palm lies on the surface with the fingers where the key points them, or
 * along the line of the region on the side from which the arm comes. The bone
 * under the surface carries the place, so both bodies are solved for it at once.
 */
export function prepareCoupleHand(
  hand: ICoupleHand,
  { from, start, end, to }: Pick<ICouple, "from" | "start" | "end" | "to">,
  shown: (performer: string, instant: Reader.IInstant) => IPosedBody | null,
): IAutoMovieResult<{ arm: IGoalTrack; pin: IBodyPin | null; contact: Reader.IContact }, IAutoMovieCompilerFinding, null> {
  const { row, side, owner, region, fingers, shape, wrist } = hand;
  const palm = side === "left" ? "palmLeft" as const : "palmRight" as const;
  const missing = (reason: string) => motionFailure("motion.bearPerson", "reference", region,
    "a measured palm and the region that it closes on", reason, [row.action, side]);
  const body: IPosedBody | null = shown(row.performer, { filmSecond: start });
  const other: IPosedBody | null = shown(owner, { filmSecond: start });
  const site = body?.rig.sites.get(palm);
  const held = other?.rig.sites.get(region);
  const on: Frame | null = other && bodySurface(other, region);
  const arm = body && posedArm(body, side);
  if (!body || !other || !site || site.bone !== `${side}Hand` || !held || !on || !arm)
    return missing("The hand or its surface is not measured.");
  const laid: IAutoMovieQuaternion = Q.multiply(on.rotation, HALF_TURN);
  const bone = other.bones[Index[held.bone]]!;
  const way: Vector = fingers ? Q.rotateVector(Q.multiply(other.root.rotation, bone.worldRotation), fingers)
    : V.subtract(on.position, arm.shoulder);
  const lying: IAutoMovieQuaternion = Q.multiply(HALF_TURN, Q.prepareAxisAngle(UP)(layingTurn(laid, way, fingers === null)));
  const material: Frame = site.frame;
  const toWrist = Rigid.prepareParent(material);
  const motions: readonly IBodyFreedom.IMotion[] = [{ type: "turn", axis: Q.rotateVector(material.rotation, UP),
    point: material.position, least: -QUARTER, most: QUARTER }];
  const approach = prepareHoldApproach(from, start, end, to, {
    normal: V.scale(Q.rotateVector(material.rotation, UP), -1), distance: V.length(material.position),
  });
  const opening = prepareHandOpening(body.rig, side, shape);
  const mount = { performer: owner, bone: held.bone };
  const surface = (instant: Reader.IInstant): Frame | null => {
    const carrier: IPosedBody | null = shown(owner, instant);
    return carrier && bodySurface(carrier, region);
  };
  const locked = wrist ? shown(wrist.row.performer, { filmSecond: start })?.rig.sites.get(wrist.region) : undefined;
  if (wrist && !locked) return missing(`The held region ${wrist.region} is not measured.`);
  return { success: true, value: {
    arm: {
      performer: row.performer, action: row.action, limb: `${side}Arm`, start: from, end: to, keys: [start, end],
      terms: ({ filmSecond }) => filmSecond < from || filmSecond > to ? null : {
        free: [{ id: `bearing:${row.performer}:${row.action}:${side}:${start}`, share: approach(filmSecond).share, motions }],
        span: null, on: mount,
      },
      at(instant, actor) {
        const t: number = instant.filmSecond;
        if (t < from || t > to) return { success: true, value: null };
        const tip = actor.bones?.[Index[`${side}Hand`]];
        const middle = actor.bones?.[Index[`${side}LowerArm`]];
        const place: Frame | null = surface(instant);
        if (!tip || !middle || !place) return missing("An arm or its surface has no pose.");
        const { share, touch, place: come } = approach(t);
        const { position, rotation } = come(Rigid.prepareCompose(actor.root)(Rigid.bone(tip)),
          toWrist({ position: place.position, rotation: Q.multiply(place.rotation, lying) }));
        return { success: true, value: {
          point: position, rotation, bend: Rigid.preparePoint(actor.root)(middle.worldPosition),
          reach: touch ? "exact" : "along",
          ...(touch ? { contact: material.position, touch: true as const } : {}),
          ...(opening ? { fitted: opening(actor, share) } : {}),
        } };
      },
    },
    // The held forearm comes under the same place and the hand closes on it there.
    pin: wrist && locked ? {
      performer: wrist.row.performer, action: wrist.row.action, bone: locked.bone, local: locked.frame, start: from, end: to,
      at(instant) {
        const place: Frame | null = surface(instant);
        const carrier: IPosedBody | null = shown(wrist.row.performer, instant);
        const rest: Frame | null = carrier && bodySurface(carrier, wrist.region);
        return place && rest ? { position: approach(instant.filmSecond).place(rest, place).position, rotation: null, reach: "along",
          terms: { free: [], span: null, on: mount } } : null;
      },
    } : null,
    contact: {
      performer: row.performer, action: row.action, part: `${side}Hand`, start, end, kind: "grip", region: palm,
      counterpart: wrist ? wrist.row.performer : owner,
      support: { kind: "person", subject: wrist ? wrist.row.performer : owner, type: "region", region: wrist ? wrist.region : region },
    },
  } };
}
