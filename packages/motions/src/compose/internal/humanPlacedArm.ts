import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { humanArmCarryCarried } from "./humanArmCarryCarried";
import { humanHandShape } from "./humanHandShape";
import type { IHumanPalmOnSpherePlace } from "./IHumanPalmOnSpherePlace";
import { humanPalmOnSphereAxes } from "./humanPalmOnSphereAxes";
import { humanPalmOnSpherePlace } from "./humanPalmOnSpherePlace";
import { prepareHumanHandGoal } from "../../posture/internal/HumanHandTarget";
import type { IHumanPlacedFK } from "./IHumanPlacedFK";

/*
 * An arm carried to a place of the air: the hand surface laid on a point with a
 * facing, the arm's reach, hold and return planned as one trajectory over the
 * span the law states (`humanArmCarryCarried`) and the fingers
 * shaped by the weight; without a span, the deprecated joint-space carry by the
 * weight. The exercise, stretching, dance and sport laws place their arms this
 * way, at named grid places of the body
 * (`placeHumanTargetGrid`) moved by their own curves.
 */

/*
 * The arm and the fingers laid at a place. The canonical body and configured
 * surface/shape/bend remain unchanged for the primitive's lifetime; the
 * actual place, facing, forward and current posture are read independently at
 * every requested second.
 * Parameter props: The arm.
 * Returns: The arm's and the hand's primitives.
 */
export function humanPlacedArm(
  props: IAutoMovieMotionHumanPlaced.IArm,
): IAutoMovieMotionHumanPrimitive[] {
  const surface: IAutoMovieMotionHumanHand.Surface = props.surface ?? "palm";
  const shape: IAutoMovieMotionHumanHand.Shape = props.shape ?? "flat";
  const target: ReturnType<typeof prepareHumanHandGoal> =
    prepareHumanHandGoal(props.body, props.side, {
      surface,
      shape,
      ...(props.bend === undefined ? {} : { bend: props.bend }),
    });
  // The goal's family (`IAutoMovieHumanLimbGoal.family`), which the arm
  // planner chooses within and the goal is written at once chosen: a hand
  // on a sphere (`sphere`) moves its contact round it by two turns, the
  // palm's normal the sphere's there (`HumanPalmOnSphere`).
  const sphere: IAutoMovieMotionHumanPlaced.ISphere | undefined = props.sphere;
  const axes: readonly IAutoMovieHumanLimbGoalAxisRange[] =
    sphere === undefined
      ? []
      : humanPalmOnSphereAxes(props.body, props.side, sphere.radius);
  // A free roll (`roll`) is the fingers' turn about the surface's normal:
  // the goal's freedom (`IAutoMovieHumanLimbGoal.freedom`) about the
  // surface's normal in the hand's own frame, through the contact on it,
  // which the arm planner leaves the hand to turn about continuously: a
  // palm on a sphere's (`sphere`), or a face on a plane's.
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    HumanHand.offset(props.body, props.side, surface, shape).normal,
  );
  const free: IAutoMovieMotionContactFreedom | undefined =
    props.roll !== true
      ? undefined
      : sphere !== undefined
        ? { type: "sphere", normal }
        : { type: "slab", normal };
  let taken: readonly number[] = axes.map(
    (axis: IAutoMovieHumanLimbGoalAxisRange): number => axis.from,
  );
  return [
    humanArmCarryCarried({
      body: props.body,
      side: props.side,
      from: props.from,
      to: props.to,
      rest: props.rest,
      weight: props.weight,
      ...(props.span === undefined ? {} : { span: props.span }),
      ...(props.together === undefined ? {} : { together: props.together }),
      goal: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        resolution?: IHumanPlacedFK,
        projection?: IROM,
      ): IAutoMovieHumanLimbGoal => {
        const at: ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =
          props.place(posture, seconds, resolution, projection);
        const forward: IAutoMovieVector3 | undefined = at.forward;
        // A place that names no forward has no turn of its own to free or
        // carry round a sphere: it is held as it is.
        const chosen: boolean = axes.length > 0 && forward !== undefined;
        function placed(values: readonly number[]): IAutoMovieHumanLimbGoal {
          const moved: Omit<IHumanPalmOnSpherePlace, "forward"> & {
            forward: IAutoMovieVector3 | undefined;
          } =
            !chosen || sphere === undefined || forward === undefined
              ? { point: at.point, facing: at.facing, forward }
              : humanPalmOnSpherePlace(
                  { point: at.point, facing: at.facing, forward },
                  sphere.radius,
                  values[0]!,
                  values[1]!,
                );
          const goal: IAutoMovieHumanLimbGoal = target(
            posture,
            {
              point: moved.point,
              normal: AutoMovieEngineVector3.scale(moved.facing, -1),
            },
            moved.forward,
          );
          return free === undefined || forward === undefined
            ? goal
            : { ...goal, freedom: free };
        }
        // Once the sphere has left the hand (`ISphere.until`) the hand holds
        // nothing: its goal keeps the wrist where the held frame puts it,
        // and asks no turn, surface contact or task limit of the hand.
        const released: boolean =
          sphere?.until !== undefined && seconds > sphere.until;
        // The release is the hand's last touch of the sphere, met exactly
        // (`IAutoMovieHumanLimbGoal.touch`).
        const touching: boolean =
          sphere?.until !== undefined && seconds === sphere.until;
        function written(values: readonly number[]): IAutoMovieHumanLimbGoal {
          const held: IAutoMovieHumanLimbGoal = placed(values);
          if (touching) return { ...held, touch: true };
          if (!released) return held;
          const {
            rotation: _rotation,
            contact: _contact,
            limits: _limits,
            freedom: _freedom,
            ...path
          }: IAutoMovieHumanLimbGoal = held;
          return path;
        }
        const goal: IAutoMovieHumanLimbGoal = written(taken);
        if (!chosen) return goal;
        return {
          ...goal,
          family: {
            key: `placed:${props.side}:${props.from}:${props.to}`,
            axes,
            choose: (values: readonly number[]): void => {
              taken = [...values];
            },
            at: written,
          },
        };
      },
    }),
    humanHandShape({
      side: props.side,
      shape,
      from: props.from,
      to: props.to,
      weight: props.weight,
    }),
  ];
}

/*
 * Genuine current-person ROM metadata forwarded without changing raw
 * authored-trunk policy.
 */
type IROM = Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3];
