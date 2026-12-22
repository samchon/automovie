import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import { prepareClosingHand } from "../finger-closure/prepareClosingHand";
import { preparePinch } from "../finger-closure/preparePinch";
import type { IFrameKey } from "../human-custody/IFrameKey";
import type { IGripArrangement } from "../human-custody/IGripArrangement";
import { selectGrip } from "../human-custody/selectGrip";
import { transverseWrap } from "../human-custody/transverseWrap";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IRig } from "../performance/retainedRigs";
import { layHand } from "./layHand";

const ORIGIN: Vector = V.create(0, 0, 0);
const X: Vector = V.create(1, 0, 0);
const Y: Vector = V.create(0, 1, 0);
const Z: Vector = V.create(0, 0, 1);
const REST: Frame = { position: ORIGIN, rotation: Q.identity() };

const about = (axis: Vector, point: Vector): IBodyFreedom.IMotion =>
  ({ type: "turn", axis, point, least: -180, most: 180 });

/** The fist on a bar along the X of a frame, from either end of it. */
const wrap = (bar: Frame, motions: readonly IBodyFreedom.IMotion[]): IGripArrangement[] =>
  [transverseWrap(1), transverseWrap(-1)].map((turn) =>
    ({ socket: { position: bar.position, rotation: Q.multiply(bar.rotation, turn) }, motions }));

/**
 * Select how a hand holds the working part of a mechanism.
 *
 * A handle is held as a handle in the hand is. A knob, a slider and a frame
 * without a body state only the way out of their contact, so the hand comes
 * against it at any turn about it. The pin of a crank turns in the fist. A rim is
 * held anywhere along it.
 *
 * @param props.site The measured part, absent for a frame that no prop carries.
 * @param props.keys The frames of the part in the world while it is held.
 * @returns The hand bone in the frame of the part, and what is left open in the hand bone's.
 */
export function selectDriveGrip(props: {
  readonly context: Pick<IGoalContext, "base" | "props">;
  readonly rig: IRig;
  readonly owner: Reader.ISubject;
  readonly side: AutoMovieHumanSide;
  readonly target: { readonly prop: string; readonly id: string; readonly radius: number | undefined } | null;
  readonly site: IAutoMovieAffordance | undefined;
  readonly keys: readonly IFrameKey[];
}): IAutoMovieResult<ReturnType<typeof layHand>, IAutoMovieCompilerFinding, null> {
  const { context, rig, owner, side, target, site, keys } = props;
  const grip: Frame = rig.sites.get(side === "left" ? "gripLeft" : "gripRight")!.frame;
  const radius: number | undefined = target?.radius ?? (site?.kind === "wheel" ? site.radius : undefined);
  const guided: boolean = site?.kind === "slider" || site?.kind === "knob" || site?.kind === "button" || site?.kind === "trigger";
  if (target && radius === undefined && !guided) {
    const handle: Frame = context.props.sites.get(target.prop)?.get(target.id) ?? REST;
    const root = Rigid.prepareParent(handle);
    const choice = selectGrip({ context, rig, owner, side, prop: target.prop, site: target.id, handle, middle: false,
      keys: keys.map(({ time, pose }) => ({ time, pose: root(pose) })) });
    if (!choice.success) return choice;
    return { success: true, value: { free: choice.value.free,
      hand: Rigid.prepareParent(grip)(Rigid.prepareRelative(handle)(choice.value.local)) } };
  }
  const hold = { context, rig, owner, side, keys };
  if (radius === undefined) {
    // The palm, or the fingers that pinch, come against the way out of the contact.
    if (site?.grip !== "precision" && site?.grip !== "lateral") return { success: true, value: layHand({ ...hold, surface: grip,
      arrangements: [{ socket: { position: ORIGIN, rotation: transverseWrap(1) }, motions: [about(Y, ORIGIN)] }] }) };
    const measured = prepareClosingHand(rig, side);
    if (!measured.success) return measured;
    return { success: true, value: layHand({ ...hold, surface: preparePinch(measured.value).socket,
      arrangements: [{ socket: { position: ORIGIN, rotation: Q.prepareAxisAngle(X)(90) }, motions: [about(Y, ORIGIN)] }] }) };
  }
  if (site?.kind !== "wheel") {
    const pin: Vector = V.create(radius, 0, 0);
    return { success: true, value: layHand({ ...hold, surface: grip,
      arrangements: wrap({ position: pin, rotation: Q.prepareAxisAngle(Z)(90) }, [about(Y, pin)]) }) };
  }
  // The rim is first taken where it is nearest to the shoulder.
  const shoulder = owner.bones?.[Index[`${side}UpperArm`]];
  const near: Vector = shoulder && keys[0]
    ? Rigid.prepareLocalPoint(keys[0].pose)(Rigid.preparePoint(owner.root)(shoulder.worldPosition)) : X;
  const spoke: Rotation = Q.prepareAxisAngle(Y)(Math.atan2(-near.z, near.x) * Rotations.RAD2DEG);
  const rim: Vector = Q.rotateVector(spoke, V.create(radius, 0, 0));
  // The bar lies along the tangent, a quarter turn on from the spoke.
  const { hand, free } = layHand({ ...hold, surface: grip, arrangements: wrap(
    { position: rim, rotation: Q.multiply(spoke, Q.prepareAxisAngle(Y)(90)) }, [about(Q.rotateVector(spoke, Z), rim)]) });
  const hub: Frame = Rigid.inverse(hand);
  return { success: true, value: { hand, free: [about(Q.rotateVector(hub.rotation, Y), hub.position), ...free] } };
}
