import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareHumanObjectState,
} from "../object-articulation/prepareHumanObjectState";
import {
  prepareHumanObjectPose,
} from "../object-articulation/prepareHumanObjectPose";
import {
  prepareHumanPerformanceBones,
} from "../human-performance-reading/prepareHumanPerformanceBones";
import {
  prepareHumanPerformanceHand,
} from "../human-performance-reading/prepareHumanPerformanceHand";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import {
  findHumanProp,
} from "../action-placement";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/**
 * The carrier of one span: a worn span rides its bone, a mounted one the other
 * prop's socket, a held one its hand's grip socket, on the span's hand
 * trajectory where the performance has prepared it and as the performance
 * displays it before. The span fixes the bone, the socket's prop and, for a prop
 * that never articulates, the socket itself.
 *
 * A mounted span reads its socket's prop with the read's visits handed on, so a
 * chain that returns to a prop at the same second is refused by the prop's read.
 */
export function prepareHumanHoldCarrier(
  self: IHumanPerformanceState,
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHumanHoldCarrier {
  if (w.mount !== undefined) return prepareSocket(self, w.mount);
  const { subject, side, bone } = w;
  if (bone === undefined) {
    const prepared: typeof w.hand = w.hand;
    if (prepared !== undefined)
      return (t, _own, _path, carrierBones): IAutoMovieRigidTransform =>
        prepared(t, carrierBones);
    const handOf: ReturnType<typeof prepareHumanPerformanceHand> =
      prepareHumanPerformanceHand(self, subject, side);
    return (t, _own, _path, carrierBones): IAutoMovieRigidTransform =>
      (w.hand ?? handOf)(t, carrierBones);
  }
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const index: number = AutoMovieEngineBoneIndex[bone];
  const shown: ReturnType<typeof prepareHumanPerformanceBones> =
    prepareHumanPerformanceBones(self, subject, requested);
  return (t, _own, _path, carrierBones): IAutoMovieRigidTransform => {
    const carried: IAutoMovieResolvedBone | undefined =
      carrierBones?.(t, subject, index)?.[index];
    const worn: IAutoMovieResolvedBone =
      carried === undefined ? shown(t)[index]! : carried;
    return { position: worn.worldPosition, rotation: worn.worldRotation };
  };
}

/**
 * A prop's socket in the world at a film second: the prop's own frame and the
 * socket as the prop's articulations pose it then (a bow's nocking point drawn
 * back with its string). The performer's supplied bones stay the source of
 * every worn or held ancestor's frame, as for a direct hold. A socket of no prop
 * is refused where it is read.
 */
function prepareSocket(
  self: IHumanPerformanceState,
  mount: IAutoMovieMotionHumanPerformanceState.IGripMount,
): IHumanHoldCarrier {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, mount.prop);
  if (state === undefined)
    return (): never => {
    throw refuseHumanMissing("prop", mount.prop, [
      ...self.props.map(({ prop }): string => prop.subject),
    ]);
  };
  const onto: IAutoMovieMotionHumanProp = state.prop;
  const declared: readonly IAutoMovieAffordance[] = onto.affordances ?? [];
  const point: string = mount.point;
  const index: number = declared.findIndex(
    (site: IAutoMovieAffordance): boolean => site.id === point,
  );
  const rest: readonly IAutoMovieAffordance[] | undefined =
    onto.articulate === undefined ? declared : undefined;
  const moves: ReturnType<NonNullable<typeof onto.point>> | undefined =
    onto.point?.(mount.point);
  const stateOf: ReturnType<typeof prepareHumanObjectState> =
    prepareHumanObjectState(self, onto);
  const poseOf: ReturnType<typeof prepareHumanObjectPose> =
    prepareHumanObjectPose(self, onto);
  return (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform => {
    // A receiver that publishes its contacts' displayed frames carries the
    // socket where it displays it, as a put-down onto it aimed.
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      moves?.(t, stateOf(t));
    if (placed?.rotation !== undefined)
      return { position: placed.point, rotation: placed.rotation };
    const frame: IAutoMovieRigidTransform = state.frame(t, own, path);
    const posed: readonly IAutoMovieAffordance[] =
      rest ?? poseOf(t).affordances;
    const indexed: IAutoMovieAffordance | undefined = posed[index];
    const found: IAutoMovieAffordance | undefined =
      rest !== undefined || indexed?.id === point
        ? indexed
        : socket(posed, point);
    if (found === undefined)
      throw refuseHumanMissing(
        "prop",
        `${mount.prop}.${mount.point}`,
        posed.map((a: IAutoMovieAffordance): string => a.id),
        "point",
      );
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          found.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          found.frame.rotation,
        ),
      ),
    };
  };
}

/**
 * The socket a mount names among the affordances a prop is posed with.
 */
function socket(
  affordances: readonly IAutoMovieAffordance[],
  point: string,
): IAutoMovieAffordance | undefined {
  return affordances.find((a: IAutoMovieAffordance): boolean => a.id === point);
}
