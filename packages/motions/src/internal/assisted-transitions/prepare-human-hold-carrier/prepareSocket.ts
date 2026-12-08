import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement";
import { refuseHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import { prepareHumanObjectPose } from "../../object-articulation/prepareHumanObjectPose";
import { prepareHumanObjectState } from "../../object-articulation/prepareHumanObjectState";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanHoldCarrier } from "../IHumanHoldCarrier";
import { socket } from "./socket";

/**
 * A prop's socket in the world at a film second: the prop's own frame and the
 * socket as the prop's articulations pose it then (a bow's nocking point drawn
 * back with its string). The performer's supplied bones stay the source of
 * every worn or held ancestor's frame, as for a direct hold. A socket of no prop
 * is refused where it is read.
 */
export function prepareSocket(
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
