import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import type { IHumanGripOnHeld } from "../grasp/IHumanGripOnHeld";
import { prepareHumanGripOnAt } from "../grasp/prepareHumanGripOnAt";
import { propOf } from "./propOf";

/**
 * Prepares a hand holding a prop's affordance: where the wrist goes, how
 * the hand is turned, how its digits close, and what it may turn freely, read
 * from the prop's displayed frame at a second.
 */
export function gripPrepareAt(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanGrip.IAt, "target" | "side" | "grip">,
): (t: number) => IAutoMovieMotionHumanGrip.IHeld {
  const subject: string = propOf(props.target);
  const wrist: number = context.body.measure.forearm;
  const held: (t: number) => IHumanGripOnHeld = prepareHumanGripOnAt(
    context,
    context.body,
    {
      subject,
      affordance: props.target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { kind: props.grip }),
      bend: { x: 0, y: 0, z: 0 },
    },
  );
  return (t: number): IAutoMovieMotionHumanGrip.IHeld => {
    const read: IHumanGripOnHeld = held(context.offset + t);
    const goal: IAutoMovieHumanLimbGoal = {
      ...read.goal,
      bend: {
        x: read.goal.point.x,
        y: read.goal.point.y - wrist,
        z: read.goal.point.z,
      },
    };
    const closure: IAutoMovieMotionHumanGrip.ICloseResult =
      prepareCloseHumanGrip(
        context.body,
        props.side,
        props.grip ?? read.target.grip,
      )(
        { point: goal.point, rotation: goal.rotation! },
        read.target.colliders,
      );
    const inside: [string, number] | undefined = Object.entries(
      closure.gaps,
    ).find(
      ([, gap]: [string, number | undefined]): boolean => (gap ?? 0) < 0,
    ) as [string, number] | undefined;
    if (inside !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "affordance",
        value: props.target.site,
        feasible: null,
        reason: `the ${inside[0]} would close ${(-inside[1] * 1000).toFixed(1)} mm inside the part`,
        fix: "choose another grip kind or affordance",
      });
    const free: IAutoMovieMotionContactFreedom | undefined = goal.freedom;
    return {
      goal,
      closure,
      aperture: read.aperture,
      ...(free !== undefined &&
      (free.type === "cylinder" || free.type === "hook") &&
      goal.contact !== undefined
        ? { line: { point: goal.contact, axis: free.axis } }
        : {}),
    };
  };
}
