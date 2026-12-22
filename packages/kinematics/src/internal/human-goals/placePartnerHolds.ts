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
import { motionFailure } from "../motion/motionFailure";
import { contactMotions } from "./contactMotions";
import { goalFrame } from "./goalFrame";
import type { IContactMotions } from "./IContactMotions";
import type { IGoalContext } from "./IGoalContext";
import type { IPartnerHold } from "./IPartnerHold";
import { shownSurface } from "./shownSurface";

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };
const DOWN: Vector = { x: 0, y: -1, z: 0 };
/** One surface lies on another with the normals opposed. */
const HALF_TURN = { x: 0, y: 0, z: 1, w: 0 } as const;
/** Fingers lie across a limb or along it, never the other way round. */
const QUARTER: number = 90;

/**
 * Place each touch of linked performers in the reference of both bodies.
 *
 * Two touches that join the same two bones are one joint, told from both sides.
 * One of its two surfaces leads: it passes near the middle between both
 * references, or holds the place that the touch declares. The other one holds to
 * it, as every touch on a partner does, and the common solve brings the two
 * bodies together.
 */
export function placePartnerHolds(context: IGoalContext, holds: readonly IPartnerHold[]): placePartnerHolds.IPlaced[] {
  const mates = new Map<IPartnerHold, IPartnerHold>();
  for (const hold of holds) {
    const mate: IPartnerHold | undefined = holds.find((other) => other.partner === hold.row.performer &&
      hold.partner === other.row.performer && other.own.bone === hold.on.bone && other.on.bone === hold.own.bone &&
      Math.max(hold.arrival, other.arrival) < Math.min(hold.departure, other.departure));
    if (mate) mates.set(hold, mate);
  }
  const shown = (performer: string, surface: IPartnerHold.ISurface, instant: Reader.IInstant): Frame | null =>
    shownSurface(context, performer, surface, instant);
  /**
   * The palm of the leading one of two joined hands: across the line between the
   * shoulders, with the fingers on from both arms.
   */
  function joined(hold: IPartnerHold, mate: IPartnerHold, position: Vector, instant: Reader.IInstant): Frame["rotation"] | null {
    const [from, to] = [hold, mate].map(({ row: { performer }, hand }) => {
      const actor = context.base(performer, instant);
      const shoulder = actor?.bones?.[Index[`${hand!}UpperArm`]];
      return actor && shoulder ? Rigid.preparePoint(actor.root)(shoulder.worldPosition) : null;
    });
    if (!from || !to) return null;
    const both: Vector = V.add(V.subtract(position, from), V.subtract(position, to));
    const fingers: Vector = V.length(both) > 0 ? both : DOWN;
    const across: Vector = V.cross(fingers, V.subtract(to, from));
    // A leader's palm faces back and the hand behind it faces forward.
    return V.length(across) > 0
      ? Rotation.aimPlane(UP, FORWARD, V.scale(V.normalize(across), hold.hand === "right" ? 1 : -1), fingers, 0) : null;
  }
  return holds.map((hold): placePartnerHolds.IPlaced => {
    const mate: IPartnerHold | null = mates.get(hold) ?? null;
    const leads: boolean = mate !== null && leading(hold, mate);
    const at = hold.hold.at ?? mate?.hold.at;
    const owner: string = hold.hold.at || !mate ? hold.row.performer : mate.row.performer;
    function declared(instant: Reader.IInstant): IAutoMovieResult<Frame | null, IAutoMovieCompilerFinding, null> {
      if (!at) return { success: true, value: null };
      const actor = context.base(owner, instant);
      return actor ? goalFrame(context, at, instant, actor) : missing(hold);
    }
    /** Where the leading surface of a joint stands. */
    function stand(first: IPartnerHold, second: IPartnerHold, instant: Reader.IInstant): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
      const place = declared(instant);
      if (!place.success) return place;
      const a: Frame | null = shown(first.row.performer, first.own, instant);
      const b: Frame | null = shown(second.row.performer, second.own, instant);
      if (!a || !b) return missing(hold);
      const position: Vector = place.value?.position ?? V.scale(V.add(a.position, b.position), 0.5);
      return { success: true, value: { position,
        rotation: (first.hand && second.hand ? joined(first, second, position, instant) : null) ?? a.rotation } };
    }

    // ---- how the touch may give
    const freedom = hold.hold.freedom ?? mate?.hold.freedom;
    const open: IContactMotions | null | undefined = freedom && contactMotions(freedom, hold.own.frame);
    const normal: Vector = Q.rotateVector(hold.own.frame.rotation, UP);
    const point: Vector = hold.own.frame.position;
    let turn: number = 0;
    if (open) turn = -open.bias;
    else if (hold.hand && !mate) {
      // The hand closes with its fingers on from the arm, or straight over a limb.
      const instant: Reader.IInstant = { filmSecond: hold.arrival };
      const on: Frame | null = shown(hold.partner, hold.on, instant);
      const actor = context.base(hold.row.performer, instant);
      const shoulder = actor?.bones?.[Index[`${hold.hand}UpperArm`]];
      if (on && actor && shoulder) {
        const way: Vector = V.subtract(on.position, Rigid.preparePoint(actor.root)(shoulder.worldPosition));
        const laid = Q.multiply(on.rotation, HALF_TURN);
        const side: number = V.dot(way, Q.rotateVector(laid, { x: 1, y: 0, z: 0 }));
        const ahead: number = V.dot(way, Q.rotateVector(laid, FORWARD));
        turn = hold.hold.kind === "grip" ? ahead < 0 ? 180 : 0 : Math.atan2(side, ahead) / Q.DEG2RAD;
      }
    }
    const lying: Frame["rotation"] = turn === 0 ? HALF_TURN
      : Q.multiply(HALF_TURN, Q.prepareAxisAngle(open ? open.axis : UP)(turn));
    const motions: readonly IBodyFreedom.IMotion[] = leads
      ? hold.hand && mate!.hand ? [{ type: "turn", axis: Q.rotateVector(hold.own.frame.rotation, FORWARD), point,
        least: -QUARTER, most: QUARTER }] : []
      : open ? open.motions
        : hold.hand ? [{ type: "turn", axis: normal, point, least: -QUARTER, most: QUARTER }] : [];

    return {
      source: hold, mate, leads, motions, placed: at !== undefined,
      turns: hold.hand !== null || (!leads && open !== undefined),
      refused: open === null,
      at(instant) {
        if (leads) return stand(hold, mate!, instant);
        let on: Frame | null = shown(hold.partner, hold.on, instant);
        if (!on) return missing(hold);
        if (at && !mate) {
          const place = declared(instant);
          if (!place.success) return place;
          on = { position: place.value!.position, rotation: on.rotation };
        } else if (at && mate?.hand && mate.arrival <= instant.filmSecond && instant.filmSecond <= mate.departure) {
          // The leading hand has a place to keep, and the touch counts from there.
          const place = stand(mate, hold, instant);
          if (!place.success) return place;
          on = Rigid.prepareCompose(Rigid.prepareParent(mate.own.frame)(place.value))(hold.on.frame);
        }
        return { success: true, value: { position: on.position, rotation: Q.multiply(on.rotation, lying) } };
      },
    };
  });
}

/** Companion types of {@link placePartnerHolds}. */
export namespace placePartnerHolds {
  export interface IPlaced {
    readonly source: IPartnerHold;
    /** The same joint as the partner declares it, null for a touch of one side. */
    readonly mate: IPartnerHold | null;
    /** Whether the partner's surface holds to this one. */
    readonly leads: boolean;
    /** Whether the declaration gives the place of the touch. */
    readonly placed: boolean;
    /** Whether the attitude of the surface counts beside its place. */
    readonly turns: boolean;
    /** Whether the declared freedom has no law. */
    readonly refused: boolean;
    /** What the touch leaves open, in the bone of the surface. */
    readonly motions: readonly IBodyFreedom.IMotion[];
    /** The world frame of the touching surface. */
    at(instant: Reader.IInstant): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
  }
}

/** A part that has no hand to come with leads a hand, then the leader leads its follower. */
function leading(hold: IPartnerHold, mate: IPartnerHold): boolean {
  if ((hold.hand === null) !== (mate.hand === null)) return hold.hand === null;
  return hold.role === mate.role ? hold.row.performer < mate.row.performer : hold.role === "lead";
}

function missing({ row, partner }: IPartnerHold) {
  return motionFailure("motion.link", "reference", partner, "two posed performers", "A linked body has no pose.", [row.action]);
}
