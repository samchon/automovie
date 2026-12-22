import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanGraspUse,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { attitudeTrace } from "../body-solve/attitudeTrace";
import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import { preparePinch } from "../finger-closure/preparePinch";
import type { IRig } from "../performance/retainedRigs";
import { chooseGrip } from "./chooseGrip";
import type { GripKey } from "./GripKey";
import { gripArrangements } from "./gripArrangements";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import { prepareEasyHand } from "./prepareEasyHand";
import { prepareUseKey } from "./prepareUseKey";

/**
 * Select how one hand of a performer holds a handle of a prop that takes a known way.
 *
 * @param props.handle The handle in the prop's frame.
 * @param props.keys The frames of the prop while it is held. Where the carrying
 *   posture of the hand itself is stated, the prop follows the hand.
 * @param props.middle Whether the hand is to be on the middle of the handle.
 * @returns The grip socket in the prop's frame, and what is left open in the hand bone's.
 */
export function selectGrip(props: {
  readonly context: Pick<ICustodyAction, "base" | "props">;
  readonly rig: IRig;
  readonly owner: Reader.ISubject;
  readonly side: AutoMovieHumanSide;
  readonly prop: string;
  readonly site: string;
  readonly handle: Frame;
  readonly keys: readonly IFrameKey[];
  readonly middle: boolean;
  readonly use?: IAutoMovieMotionHumanGraspUse.IUse;
}): IAutoMovieResult<ReturnType<typeof chooseGrip>, IAutoMovieCompilerFinding, null> {
  const { context, rig, owner, side, prop, handle, keys, middle, use } = props;
  const ease = rig.human ? prepareEasyHand(rig, side) : null;
  const grip = rig.sites.get(side === "left" ? "gripLeft" : "gripRight");
  if (!ease || !grip) return { success: true, value: { local: handle, free: [] } };
  const item = context.props.participants?.get(prop);
  const site = item?.affordances?.find(({ id }) => id === props.site);
  const spheres = (item?.shapes ?? []).flatMap((shape) => shape.kind === "sphere"
    ? [{ centre: shape.transform.position, radius: shape.radius }] : []);
  const round = context.props.spheres?.get(prop);
  if (round) spheres.push(round);
  const ball: boolean = site?.kind === "handle" && site.symmetry === "round" && spheres.some(({ centre, radius }) =>
    site.aperture === 2 * radius && V.equals(centre, handle.position));
  // Fingers that pinch hold a thing between their pads, not in the fist.
  const pinches: boolean = site?.kind === "rein" || (site?.kind === "handle" && (site.grip === "precision" || site.grip === "lateral"));
  const measured = pinches && !ball ? prepareClosingHand(rig, side) : null;
  if (measured && !measured.success) return measured;
  const surface: Frame = measured ? preparePinch(measured.value).socket : grip.frame;
  // The palm's skin faces the way of the socket's normal.
  const palm = rig.sites.get(side === "left" ? "palmLeft" : "palmRight");
  const depth: number = palm && palm.bone === grip.bone ? -Rigid.prepareLocalPoint(grip.frame)(palm.frame.position).y : 0;
  const breadth: number = rig.measures?.get("handBreadth") ?? knuckleSpan(owner, side);
  const slide: number = middle || !site?.length || !breadth ? 0 : Math.max(0, (site.length - breadth) / 2);
  const takes = keys.flatMap(({ time, pose, carrySocket }, i): GripKey[] => {
    if (carrySocket) return [];
    const actor = i === 0 ? owner : context.base(owner.id, { filmSecond: time, side: "left" });
    const hand = actor && ease(actor, Rigid.prepareCompose(pose)(handle).position);
    if (!hand) return [];
    const socket = Q.multiply(hand, surface.rotation);
    return [(rotation) => attitudeTrace(Q.multiply(pose.rotation, rotation), socket)];
  });
  const used = use && prepareUseKey({ rig, owner, side, use, handle, ease, surface,
    tip: context.props.sites.get(prop)?.get(use.tip) });
  if (used && !used.success) return used;
  const choice = chooseGrip({ handle, grip: surface, takes, uses: used ? [used.value] : [],
    arrangements: gripArrangements({ site, ball, lengthwise: use?.line === "forearm", depth, slide }) });
  // A hold is stated by the grip socket, whichever part of the hand has chosen it.
  return { success: true, value: measured
    ? { ...choice, local: Rigid.prepareCompose(Rigid.prepareParent(surface)(choice.local))(grip.frame) } : choice };
}

/** The breadth of a hand between the outer knuckles, in metres, zero for a hand without them. */
function knuckleSpan(owner: Reader.ISubject, side: AutoMovieHumanSide): number {
  const index = owner.bones?.[Index[`${side}IndexProximal`]], little = owner.bones?.[Index[`${side}LittleProximal`]];
  // The knuckles' centres stand half a finger inside either edge, and four fingers lie side by side.
  return index && little ? V.distance(index.worldPosition, little.worldPosition) * 4 / 3 : 0;
}
