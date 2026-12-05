import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieMotionHumanMountRider, IAutoMovieMotionHumanProp, IAutoMovieMotionTarget, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IContext as IPrepareReadPropGripContext } from "./prepare-read-prop-grip/IContext";
import type { IReader as IPrepareReadPropGripReader } from "./prepare-read-prop-grip/IReader";

/**
 * Prepare a reader of a prop's named point as a hand grip at a film second.
 *
 * A handle affordance of the same id adds half its aperture as the radius
 * and its local +X, turned by the prop's frame, as the wrapped axis.
 *
 * @param on The prop's subject id.
 * @param axis The refusal axis naming the parameter that chose the point.
 * @throws {AutoMovieMotionHumanRefusal} When the prop has no point `id`.
 */
export function prepareReadPropGrip(
  context: IPrepareReadPropGripContext,
  on: string,
  id: string,
  axis: string,
): (t: number) => IAutoMovieMotionHumanMountRider.IHoldGrip {
  const support: IPrepareReadPropGripReader = context.prop(on);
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

/** The axis a handle is wrapped about, in its affordance frame. */
const HANDLE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
