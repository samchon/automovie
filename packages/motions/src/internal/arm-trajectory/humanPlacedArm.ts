import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanHandShape } from "../hand-kinematics/humanHandShape";
import { prepareHumanHandGoal } from "../hand-kinematics/prepareHumanHandGoal";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import type { IHumanPalmOnSpherePlace } from "../prop-interception/IHumanPalmOnSpherePlace";
import { humanPalmOnSphereAxes } from "../prop-interception/humanPalmOnSphereAxes";
import { prepareHumanPalmOnSpherePlace } from "../prop-interception/prepareHumanPalmOnSpherePlace";
import { humanArmCarryCarried } from "./humanArmCarryCarried";

/*
 * An arm carried to a place of the air: the hand surface laid on a point with a
 * facing, the arm's reach, hold and return planned as one trajectory over the
 * span the law states (`humanArmCarryCarried`) and the fingers
 * shaped by the weight; without a span, the deprecated joint-space carry by the
 * weight. The exercise, stretching, dance and sport laws place their arms this
 * way, at named grid places of the body
 * (`placeHumanTargetGrid`) moved by their own curves.
 */

/**
 * The arm and the fingers laid at a place. The canonical body and configured
 * surface/shape/bend remain unchanged for the primitive's lifetime; the
 * actual place, facing, forward and current posture are read independently at
 * every requested second. The caller must bind place and facing to that
 * posture, second and immutable authored inputs only. A live reader must
 * use the general carry path so it observes ready placement as well.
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
  const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    humanHandPrepareOffset(props.body, props.side, surface, shape)().normal,
  );
  const free: IAutoMovieMotionContactFreedom | undefined =
    props.roll !== true
      ? undefined
      : sphere !== undefined
        ? { type: "sphere", normal }
        : { type: "slab", normal };
  const round: ReturnType<typeof prepareHumanPalmOnSpherePlace> | undefined =
    sphere === undefined
      ? undefined
      : prepareHumanPalmOnSpherePlace(sphere.radius);
  const key: string = `placed:${props.side}`;
  const owner: object = {};
  const first: readonly number[] = axes.map(
    (axis: IAutoMovieHumanLimbGoalAxisRange): number => axis.from,
  );
  const preferred = prepareRead(first, true);
  return [
    humanArmCarryCarried({
      goalBasis: "posture",
      body: props.body,
      side: props.side,
      start: props.start,
      end: props.end,
      rest: props.rest,
      weight: props.weight,
      ...(props.span === undefined ? {} : { span: props.span }),
      ...(props.together === undefined ? {} : { together: props.together }),
      goal: preferred,
      ...(axes.length === 0
        ? {}
        : {
            prepareChosenGoal: (choice: IAutoMovieHumanLimbGoal.IGoalChoice) =>
              choice.owner === owner
                ? prepareRead(choice.values, false)
                : preferred,
          }),
    }),
    humanHandShape({
      side: props.side,
      shape,
      start: props.start,
      end: props.end,
      weight: props.weight,
    }),
  ];

  function prepareRead(
    values: readonly number[],
    offersFamily: boolean,
  ): IAutoMovieMotionHumanArmCarry.ICarry["goal"] {
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      projection?: IROM,
    ): IAutoMovieHumanLimbGoal => {
      const at: ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =
        props.place(posture, t, projection);
      const forward: IAutoMovieVector3 | undefined = at.forward;
      // A place that names no forward has no turn of its own to free or
      // carry round a sphere: it is held as it is.
      const chosen: boolean = axes.length > 0 && forward !== undefined;
      function placed(values: readonly number[]): IAutoMovieHumanLimbGoal {
        const moved: Omit<IHumanPalmOnSpherePlace, "forward"> & {
          forward: IAutoMovieVector3 | undefined;
        } =
          !chosen || round === undefined || forward === undefined
            ? { point: at.point, facing: at.facing, forward }
            : round(
                { point: at.point, facing: at.facing, forward },
                values[0]!,
                values[1]!,
              );
        const goal: IAutoMovieHumanLimbGoal = target(
          posture,
          {
            point: moved.point,
            normal: AutoMovieCoreVector3.scale(moved.facing, -1),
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
        sphere?.end !== undefined && t > sphere.end;
      // The release is the hand's last touch of the sphere, met exactly
      // (`IAutoMovieHumanLimbGoal.touch`).
      const touching: boolean =
        sphere?.end !== undefined && t === sphere.end;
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
      const goal: IAutoMovieHumanLimbGoal = written(values);
      if (!chosen || !offersFamily) return goal;
      return {
        ...goal,
        family: {
          key,
          axes,
          owner,
          identity: owner,
          at: written,
        },
      };
    };
  }
}

/**
 * Genuine current-person ROM metadata forwarded without changing raw
 * authored-trunk policy.
 */
type IROM = IAutoMovieMotionHumanPosture.Projection | undefined;
