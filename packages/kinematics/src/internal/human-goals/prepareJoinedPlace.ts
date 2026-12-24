import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IJoinedHand } from "./IJoinedHand";
import type { IPartnerHold } from "./IPartnerHold";
import { goalFrame } from "./goalFrame";

const UP: Vector = { x: 0, y: 1, z: 0 };
const FORWARD: Vector = { x: 0, y: 0, z: 1 };
const DOWN: Vector = { x: 0, y: -1, z: 0 };

/**
 * Where two joined hands are, throughout the touches that follow one another.
 *
 * A touch is at its declared place, else in the middle between both hands as
 * their bodies show them, drawn towards the arms' roots until both arms reach
 * it with a bend left. Hands that change their place go there from the named
 * instant before the change to the one after it, or in the time in which they
 * are apart. The leading surface faces across the line between the two arms'
 * roots, with its tangent on from both of them.
 *
 * @param hands The leading hand first. Both name the same number of touches.
 * @reference `IAutoMovieMotionHumanMeeting.ILinkHold.at`
 */
export function prepareJoinedPlace(
  context: IGoalContext,
  hands: readonly [IJoinedHand, IJoinedHand],
): (
  instant: Reader.IInstant,
) => IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const [first, second] = hands;
  const { share } = Sampling.prepareMinimumJerk();
  const blends: IBlend[] = [];
  for (let index: number = 1; index < first.holds.length; ++index) {
    const departure: number = Math.max(
      ...hands.map(({ holds }) => holds[index - 1]!.departure),
    );
    const arrival: number = Math.min(
      ...hands.map(({ holds }) => holds[index]!.arrival),
    );
    if (departure < arrival) {
      blends.push({ from: departure, to: arrival });
      continue;
    }
    const least: number = Math.max(
      blends.at(-1)?.to ?? -Infinity,
      ...hands.map(({ holds }) => holds[index - 1]!.arrival),
    );
    const most: number = Math.min(
      ...hands.map(({ holds }) => holds[index]!.departure),
    );
    let from: number = least;
    let to: number = most;
    for (const { filmSecond } of first.holds[index]!.row.instants) {
      if (filmSecond < arrival) from = Math.max(from, filmSecond);
      else if (filmSecond > arrival) to = Math.min(to, filmSecond);
    }
    blends.push({ from, to });
  }

  /** The frame of a bone or of a surface on it, as the body shows it. */
  function shown(
    { row: { performer }, side }: IPartnerHold,
    part: "UpperArm" | "LowerArm" | "Hand",
    instant: Reader.IInstant,
  ): Frame | null {
    const actor = context.base(performer, instant);
    const bone = actor?.bones?.[Index[`${side}${part}`]];
    return actor && bone
      ? Rigid.prepareCompose(actor.root)(Rigid.bone(bone))
      : null;
  }
  function missing(
    { row, partner }: IPartnerHold,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure(
      "motion.link",
      "reference",
      partner,
      "two posed performers",
      "A linked body has no pose.",
      [row.action],
    );
  }
  function position(
    index: number,
    instant: Reader.IInstant,
  ): IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null> {
    const [a, b] = [first.holds[index]!, second.holds[index]!];
    const owner: IPartnerHold = a.hold.at ? a : b;
    const at: Target | undefined = owner.hold.at;
    if (at) {
      const actor = context.base(owner.row.performer, instant);
      if (!actor) return missing(owner);
      const frame = goalFrame(context, at, instant, actor);
      return frame.success
        ? { success: true, value: frame.value.position }
        : frame;
    }
    const limbs = [a, b].map((hold, side) => {
      const root: Frame | null = shown(hold, "UpperArm", instant);
      const bend: Frame | null = shown(hold, "LowerArm", instant);
      const tip: Frame | null = shown(hold, "Hand", instant);
      return root && bend && tip ? {
        root: root.position, hand: Rigid.preparePoint(tip)(hands[side]!.surface.position),
        // The hand itself is past the limb's two links, so the limb stays bent.
        reach: V.distance(root.position, bend.position) + V.distance(bend.position, tip.position),
      } : null;
    });
    const [one, other] = limbs;
    if (!one || !other) return missing(a);
    const middle: Vector = V.scale(V.add(one.hand, other.hand), 0.5);
    const way: Vector = V.subtract(
      V.scale(V.add(one.root, other.root), 0.5),
      middle,
    );
    return {
      success: true,
      value: V.addScaled(
        middle,
        way,
        Math.max(
          entering(V.subtract(middle, one.root), way, one.reach),
          entering(V.subtract(middle, other.root), way, other.reach),
        ),
      ),
    };
  }

  return (instant) => {
    const time: number = instant.filmSecond;
    let index: number = blends.findIndex(({ to }) => time < to);
    if (index < 0) index = blends.length;
    const here = position(index, instant);
    if (!here.success) return here;
    let place: Vector = here.value;
    const blend: IBlend | undefined = blends[index];
    if (blend && time > blend.from) {
      const next = position(index + 1, instant);
      if (!next.success) return next;
      place =
        V.prepareLerp(place, next.value)(share((time - blend.from) / (blend.to - blend.from)));
    }
    const lead: IPartnerHold = first.holds[index]!;
    const from: Frame | null = shown(lead, "UpperArm", instant);
    const to: Frame | null = shown(second.holds[index]!, "UpperArm", instant);
    if (!from || !to) return missing(lead);
    const both: Vector = V.add(
      V.subtract(place, from.position),
      V.subtract(place, to.position),
    );
    const along: Vector = V.length(both) > 0 ? both : DOWN;
    const across: Vector = V.cross(
      along,
      V.subtract(to.position, from.position),
    );
    if (!(V.length(across) >
      0)) return motionFailure("motion.link", "reference", lead.partner,
      "joined hands off the line between both arms", "The two arms leave no side for the hands to face.", [lead.row.action]);
    // The surface of a left limb faces the other way round than that of a right one.
    const normal: Vector = V.scale(
      V.normalize(across),
      lead.side === "right" ? 1 : -1,
    );
    return {
      success: true,
      value: {
        position: place,
        rotation: Rotation.aimPlane(UP, FORWARD, normal, along, 0),
      },
    };
  };
}

interface IBlend {
  readonly from: number;
  readonly to: number;
}

/** The least share of a way at which a point is within a radius of the origin, one when it never is. */
function entering(from: Vector, way: Vector, radius: number): number {
  const outside: number = V.dot(from, from) - radius * radius;
  if (outside <= 0) return 0;
  const square: number = V.dot(way, way);
  const half: number = V.dot(from, way);
  const root: number = half * half - square * outside;
  if (half >= 0 || root < 0) return 1;
  return Math.min(1, outside / (Math.sqrt(root) - half));
}
