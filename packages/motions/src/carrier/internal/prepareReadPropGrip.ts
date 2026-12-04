import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A named point of a prop as a hand's grip at a film second: the displayed
 * point and normal, the handle's wrapped axis carried by the prop's frame, and
 * half its stated aperture as the radius, as a rider's hands read a carried
 * handle (`HumanRideHands`).
 * Parameter context: The action's context.
 * Parameter on: The prop's subject id.
 * Parameter id: The point's id.
 * Parameter axis: The refusal axis naming the parameter that chose the point.
 * Returns: A reader of the grip in world metres at a film second.
 * When the prop declares no such point.
 */
export function prepareReadPropGrip(
  context: prepareReadPropGrip.IContext,
  on: string,
  id: string,
  axis: string,
): (t: number) => IAutoMovieMotionHumanMountRider.IHoldGrip {
  const support: prepareReadPropGrip.IReader = context.prop(on);
  if (!Object.hasOwn(support.prop.points, id))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value: id,
      feasible: {
        kind: "alternatives",
        values: Object.keys(support.prop.points),
      },
      reason: `${on} has no point named ${id}`,
      fix: "name one of the prop's points",
    });
  const target: IAutoMovieMotionTarget = {
    kind: "prop",
    subject: on,
    point: id,
  };
  const affordance: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean => item.id === id,
    );
  const radius: number = (affordance?.aperture ?? 0) / 2;
  const aim: ReturnType<typeof context.prepareAim> =
    context.prepareAim(target);
  return (t: number): IAutoMovieMotionHumanMountRider.IHoldGrip => {
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint = aim(t);
    const rotation: IAutoMovieQuaternion | undefined =
      affordance === undefined
        ? undefined
        : AutoMovieEngineQuaternion.multiply(
            support.frame(t).rotation,
            affordance.frame.rotation,
          );
    return {
      point: placed.point,
      normal: placed.normal,
      radius,
      ...(rotation === undefined
        ? {}
        : { axis: AutoMovieEngineQuaternion.rotateVector(rotation, HANDLE) }),
    };
  };
}

/*
 * What a prop's grip is read from.
 */
export namespace prepareReadPropGrip {
  /*
   * The action's prop readers and aim.
   */
  export interface IContext {
    /*
     * A prop's reader, by subject id.
     */
    prop(subject: string): IReader;

    /*
     * A target's displayed point and normal at a film second.
     */
    prepareAim: IAutoMovieMotionHumanActionContext["prepareAim"];
  }

  /*
   * What a grip reads of a prop: its points and affordances, and its frame.
   */
  export interface IReader {
    /*
     * The prop's named points and affordances.
     */
    prop: Pick<IAutoMovieMotionHumanProp, "points" | "affordances">;

    /*
     * The prop's frame at a film second.
     */
    frame(t: number): Pick<IAutoMovieRigidTransform, "rotation">;
  }
}

/*
 * The axis a handle is wrapped about: its affordance frame's local +X.
 */
const HANDLE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
