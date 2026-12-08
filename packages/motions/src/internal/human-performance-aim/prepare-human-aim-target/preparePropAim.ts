import {
  AutoMovieEngineBoneNames,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { findHumanProp } from "../../action-placement";
import { prepareHumanPerformanceProp } from "../../human-performance-reading/prepareHumanPerformanceProp";
import { refuseHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import { prepareHumanObjectActiveTravel } from "../../object-articulation/prepareHumanObjectActiveTravel";
import { prepareHumanObjectPoint } from "../../object-articulation/prepareHumanObjectPoint";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { HumanAimReader } from "../HumanAimReader";

/**
 * The aim at a prop's point.
 */
export function preparePropAim(
  self: IHumanPerformanceState,
  target: Extract<IAutoMovieMotionTarget, { kind: "prop" }>,
  own: IAutoMovieMotionHumanPerformanceAim.IOwn,
): HumanAimReader {
  const prop: IAutoMovieMotionHumanProp | undefined = findHumanProp(
    self,
    target.subject,
  )?.prop;
  if (prop === undefined)
    return (): never => {
    throw refuseHumanMissing("prop", target.subject, [
      ...self.props.map(({ prop }): string => prop.subject),
    ]);
  };
  const point: ReturnType<typeof prepareHumanObjectPoint> =
    prepareHumanObjectPoint(prop, target.point);
  const displayed: ReturnType<typeof prepareHumanPerformanceProp> =
    prepareHumanPerformanceProp(self, target.subject);
  const moves: ReturnType<NonNullable<typeof prop.point>> | undefined =
    prop.point?.(target.point);
  const travel: ReturnType<typeof prepareHumanObjectActiveTravel> | undefined =
    point !== undefined && (point.articulated !== undefined || moves !== undefined)
      ? prepareHumanObjectActiveTravel(self, prop)
      : undefined;
  const bones = own.subject === undefined
    ? undefined
    : AutoMovieEngineBoneNames.map((bone) => own.prepareBones([bone]));
  return (
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPerformanceAim.IResult => {
    // A part an act has moved is where the prop's state poses it.
    if (point === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "target",
        value: `${target.subject}.${target.point}`,
        feasible: {
          kind: "alternatives",
          values: Object.keys(prop.points),
        },
        reason: `prop ${target.subject} has no point named ${target.point}`,
        fix: `aim at a point the prop declares, or declare ${target.point} in the prop's points`,
      });
    const state: Readonly<Record<string, number>> | undefined = travel?.(t);
    const local: IAutoMovieMotionHumanPerformanceAim.IResult =
      (state === undefined ? undefined : point.articulated?.(state)) ??
      point.rest;
    // A part that moves within the prop is where the prop says it is.
    const moving: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      moves?.(t, state ?? {});
    if (moving !== undefined) return moving;
    // A prop the performer carries is read on the performer's own body,
    // as their own region is (`HumanPerformanceRead.prepareProp`).
    const placed: IAutoMovieRigidTransform = displayed(
      t,
      own.subject === undefined
        ? undefined
        : {
            subject: own.subject,
            bones: (bone) => bones![bone]!(posture),
          },
    );
    return {
      point: AutoMovieEngineVector3.add(
        placed.position,
        AutoMovieEngineQuaternion.rotateVector(placed.rotation, local.point),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        local.normal,
      ),
    };
  };
}
