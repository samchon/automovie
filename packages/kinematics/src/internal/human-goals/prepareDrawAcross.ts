import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { elbowBend } from "../human-hand/elbowBend";
import { prepareHandVisit } from "../human-hand/prepareHandVisit";
import { motionFailure } from "../motion/motionFailure";
import { goalFrame } from "./goalFrame";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { targetMount } from "./targetMount";

interface IDrawAcrossTrack {
  readonly arm: IGoalTrack;
  readonly contacts: readonly Reader.IContact[];
}

/**
 * Prepare the way of a hand that draws the straight edge of a prop across one
 * sounding point of a bar.
 *
 * The edge waits clear of the bar, comes down on it, slides over the point square
 * to the bar and lifts clear again. Either end of the edge may point forward, so
 * the hand takes the way round that keeps it on the side of its own shoulder.
 */
export function prepareDrawAcross(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "drawAcross" }>["props"],
): IAutoMovieResult<IDrawAcrossTrack, IAutoMovieCompilerFinding, null> {
  const { side, edge, bar, at, tilt, travel, clearance, elbow } = props;
  const { performer, action, entry, interval } = row;
  if (Math.abs(at) > 0.5 || clearance <= 0 || travel.some((share) => share < 0 || share > 1))
    return motionFailure("motion.drawAcross", "range", action, "shares of the bar and the edge and a positive clearance",
      "The stroke lies off the bar or off the edge.", [action, side]);
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const ready: number | undefined = times.get(props.ready);
  const start: number | undefined = times.get(props.start);
  const end: number | undefined = times.get(props.end);
  const lifted: number | undefined = times.get(props.lifted);
  if (ready === undefined || start === undefined || end === undefined || lifted === undefined ||
      entry > ready || ready >= start || start >= end || end >= lifted || lifted > interval.end)
    return motionFailure("motion.drawAcross", "timing", action, "ordered ready, start, end and lifted instants",
      "The phases of the stroke are missing or out of order.", [action, side]);

  const socket = side === "left" ? "gripLeft" : "gripRight";
  const custody = context.custody?.find((item) => item.prop === edge.prop && item.carrier === performer &&
    item.site === socket && item.bone === `${side}Hand` && !item.moving &&
    item.interval.start <= entry && item.interval.end >= lifted);
  if (!custody) return motionFailure("motion.drawAcross", "reference", edge.prop, "a held prop covering the stroke",
    "The operating hand does not hold the edge prop throughout the stroke.", [action, side, "edge"]);
  const grip = context.rigs.get(performer)?.sites.get(socket);
  const first: Frame | undefined = context.props.sites.get(edge.prop)?.get(edge.from);
  const last: Frame | undefined = context.props.sites.get(edge.prop)?.get(edge.to);
  if (!grip || grip.bone !== `${side}Hand` || !first || !last)
    return motionFailure("motion.drawAcross", "reference", edge.prop, "measured hand grip and edge sites",
      "The hand grip or edge endpoints are missing.", [action, side, "edge"]);
  const length: number = V.distance(first.position, last.position);
  if (length === 0) return motionFailure("motion.drawAcross", "affordance", edge.prop, "distinct edge endpoints",
    "The edge sites coincide.", [action, side, "edge"]);
  const basis: Rotation = Transform.facing({ x: 0, y: 0, z: 0 }, Q.rotateVector(first.rotation, { x: 0, y: 1, z: 0 }),
    V.scale(V.subtract(last.position, first.position), 1 / length)).rotation;
  const reach: number = context.props.participants?.get(bar.entity)?.affordances?.find((item) => item.id === bar.site)?.length ?? 0;
  const owner: Reader.ISubject | undefined = context.base(performer, { filmSecond: start });
  if (!owner) return motionFailure("motion.drawAcross", "reference", performer, "a posed performer at the stroke",
    "The performer has no pose where the edge meets the bar.", [action, side]);

  /** The prop in the frame of the bar, a share of the edge over the point and lifted off it. */
  const laid = (way: 1 | -1, share: number, lift: number): Frame => {
    const turn: Rotation = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(tilt);
    const rotation: Rotation = Q.multiply(Transform.facing({ x: 0, y: 0, z: 0 },
      Q.rotateVector(turn, { x: 0, y: -1, z: 0 }), Q.rotateVector(turn, { x: 0, y: 0, z: way })).rotation, Q.inverse(basis));
    const point: Vector = V.prepareLerp(first.position, last.position)(share);
    return { rotation, position: V.subtract({ x: at * reach, y: lift, z: 0 }, Q.rotateVector(rotation, point)) };
  };
  const opening = goalFrame(context, bar, { filmSecond: start }, owner);
  if (!opening.success) return opening;
  const shown = Rigid.prepareCompose(opening.value);
  const shoulder = owner.bones?.[Index[`${side}UpperArm`]];
  let toWrist = Rigid.prepareParent(Rigid.prepareCompose(grip.frame)(custody.frame));
  const from: Vector | undefined = shoulder && Rigid.preparePoint(owner.root)(shoulder.worldPosition);
  const far = (way: 1 | -1): number => !from ? 0
    : travel.reduce((sum, share) => sum + V.distance(from, toWrist(shown(laid(way, share, 0))).position), 0);
  const way: 1 | -1 = far(-1) < far(1) ? -1 : 1;

  let held: Frame = custody.frame;
  if (context.regrip) {
    // A prop that was in the hand from the start is held as this stroke wants it.
    const taken = context.regrip(custody, owner, travel.map((share, i) =>
      ({ time: i ? end : start, pose: shown(laid(way, share, 0)) })));
    if (!taken.success) return taken;
    held = taken.value.frame;
    toWrist = Rigid.prepareParent(Rigid.prepareCompose(grip.frame)(held));
  }
  const edgeOf = Rigid.preparePoint(Rigid.prepareCompose(grip.frame)(held));
  const { share: eased } = Sampling.prepareMinimumJerk();
  const progress = (t: number, a: number, b: number): number => eased(Math.max(0, Math.min(1, (t - a) / (b - a))));
  const drawn = (t: number): number => travel[0] + (travel[1] - travel[0]) * progress(t, start, end);
  const visit = prepareHandVisit({
    context, row, side, held: edge.prop, free: () => ({ share: 1, motions: [] }),
    start: entry, arrival: ready, release: lifted, back: lifted < interval.end ? interval.end : null,
    contact: ({ filmSecond }) => edgeOf(V.prepareLerp(first.position, last.position)(drawn(filmSecond))),
    on: (instant) => targetMount(context, bar, instant, performer),
    bend: (instant, actor, wrist) => elbowBend(context, elbow, side, instant, actor, wrist.position),
    place(instant, actor) {
      const frame = goalFrame(context, bar, instant, actor);
      const t: number = instant.filmSecond;
      const lift: number = clearance * (t < start ? 1 - progress(t, ready, start) : progress(t, end, lifted));
      return frame.success ? toWrist(Rigid.prepareCompose(frame.value)(laid(way, drawn(t), lift))) : null;
    },
  });
  return visit.success ? { success: true, value: { arm: visit.value, contacts: [] } } : visit;
}
