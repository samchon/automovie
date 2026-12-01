import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanTrunk } from "../../everyday/internal/HumanTrunk";
import { HumanBoneGroups } from "../../posture/internal/HumanBoneGroups";
import { HumanHand } from "../../posture/internal/HumanHand";
import { HumanHandTarget } from "../../posture/internal/HumanHandTarget";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanArmCarry } from "./AutoMovieMotionHumanArmCarry";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTarget } from "./AutoMovieMotionHumanTarget";
import { AutoMovieMotionHumanTargetGrid } from "./AutoMovieMotionHumanTargetGrid";
import { HumanPalmOnSphere } from "./HumanPalmOnSphere";

/*
 * An arm carried to a place of the air: the hand surface laid on a point with a
 * facing, the arm's reach, hold and return planned as one trajectory over the
 * span the law states (`AutoMovieMotionHumanArmCarry.carried`) and the fingers
 * shaped by the weight; without a span, the deprecated joint-space carry by the
 * weight. The exercise, stretching, dance and sport laws place their arms this
 * way, at named grid places of the body
 * (`AutoMovieMotionHumanTargetGrid.place`) moved by their own curves.
 */
export namespace AutoMovieMotionHumanPlaced {
  /*
   * The arm and the fingers laid at a place. The canonical body and configured
   * surface/shape/bend remain unchanged for the primitive's lifetime; the
   * actual place, facing, forward and current posture are read independently at
   * every requested second.
   * Parameter props: The arm.
   * Returns: The arm's and the hand's primitives.
   */
  export function arm(
    props: IAutoMovieMotionHumanPlaced.IArm,
  ): IAutoMovieMotionHumanPrimitive[] {
    const surface: IAutoMovieMotionHumanHand.Surface = props.surface ?? "palm";
    const shape: IAutoMovieMotionHumanHand.Shape = props.shape ?? "flat";
    const target: ReturnType<typeof HumanHandTarget.prepareGoal> =
      HumanHandTarget.prepareGoal(props.body, props.side, {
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
        : HumanPalmOnSphere.axes(props.body, props.side, sphere.radius);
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
      AutoMovieMotionHumanArmCarry.carried({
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
          resolution?: IFK,
          projection?: IROM,
        ): IAutoMovieHumanLimbGoal => {
          const at: ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> =
            props.place(posture, seconds, resolution, projection);
          const forward: IAutoMovieVector3 | undefined = at.forward;
          // A place that names no forward has no turn of its own to free or
          // carry round a sphere: it is held as it is.
          const chosen: boolean = axes.length > 0 && forward !== undefined;
          function placed(values: readonly number[]): IAutoMovieHumanLimbGoal {
            const moved: Omit<HumanPalmOnSphere.IPlace, "forward"> & {
              forward: IAutoMovieVector3 | undefined;
            } =
              !chosen || sphere === undefined || forward === undefined
                ? { point: at.point, facing: at.facing, forward }
                : HumanPalmOnSphere.place(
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
      AutoMovieMotionHumanHand.shape({
        side: props.side,
        shape,
        from: props.from,
        to: props.to,
        weight: props.weight,
      }),
    ];
  }

  /*
   * A named grid place of the air around a posture, world metres: the heights
   * are the standing body's above the floor, and the distance and the lateral
   * are read from the floor point the pelvis stands over.
   * Parameter body: The body.
   * Parameter posture: The posture the place is read around, as written so far.
   * Parameter side: The hand, which the lateral names mirror by.
   * Parameter grid: The grid names.
   * Parameter nudge: A nudge in arm lengths; none when absent.
   * Returns: The point.
   */
  export function grid(
    body: IAutoMovieMotionHumanBody,
    posture: Pick<IAutoMovieMotionHumanPosture, GridPosture>,
    side: AutoMovieHumanSide,
    grid: IAutoMovieMotionHumanTargetGridGrid,
    nudge?: IAutoMovieMotionHumanTargetGrid.INudge,
  ): IAutoMovieVector3 {
    const rest: IAutoMovieVector3 = body.rest.get("hips")!;
    const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
    const standing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
      rest,
    );
    return AutoMovieMotionHumanTarget.fallback(
      body,
      {
        root: AutoMovieEngineVector3.subtract(hips, standing),
        yaw: posture.yaw,
      },
      AutoMovieMotionHumanTargetGrid.place(
        body,
        side,
        nudge === undefined ? grid : { at: grid, nudge },
      ),
    ).point;
  }

  /*
   * Where a joint of the trunk stands on a posture, world metres.
   * Parameter body: The body.
   * Parameter posture: The posture, as written so far.
   * Parameter bone: A bone of the trunk, the head or a shoulder girdle, or an upper
   * arm, whose joint the girdle carries.
   * Parameter resolution: Optional same-person FK source borrowed for this raw
   * observation only.
   * Returns: The joint's point.
   */
  export function joint(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
    resolution?: IFK,
  ): IAutoMovieVector3 {
    return HumanTrunk.resolve(
      body,
      posture,
      undefined,
      resolution,
      new Set<AutoMovieHumanoidBone>([bone]),
    ).get(bone)!.worldPosition;
  }

  /*
   * A point carried with the chest from one posture to another: where a point
   * that stood at `point` beside the chest of `standing` lies once the chest
   * has moved to where `posture` holds it. Arms held overhead through a side
   * bend ride the chest this way.
   * Parameter body: The body.
   * Parameter standing: The posture the point was stated on.
   * Parameter posture: The posture, as written so far.
   * Parameter point: The point on `standing`, world metres.
   * Parameter resolution: Optional same-person FK loan borrowed only by the current
   * chest observation; the source standing read remains cold.
   * Returns: The point on `posture`, world metres.
   */
  export function carried(
    body: IAutoMovieMotionHumanBody,
    standing: IAutoMovieMotionHumanPosture,
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    resolution?: IFK,
  ): IAutoMovieVector3 {
    return carryFrom(body, standing)(posture, resolution)(point);
  }

  /*
   * Prepare a fixed chest frame for several points carried with a movement.
   * Parameter body: The unchanged body whose trunk carries the points.
   * Parameter standing: The unchanged posture where each source point was authored.
   * Returns: A current-posture reader; each call reads its chest once and
   * returns a point transform from the original world frame to the current
   * world frame.
   */
  export function carryFrom(
    body: IAutoMovieMotionHumanBody,
    standing: IAutoMovieMotionHumanPosture,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IFK,
  ) => (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const from: IAutoMovieResolvedBone = HumanTrunk.resolve(
      body,
      standing,
      undefined,
      undefined,
      HumanBoneGroups.CHEST,
    ).get("chest")!;
    const inverse: ReturnType<typeof AutoMovieEngineQuaternion.inverse> =
      AutoMovieEngineQuaternion.inverse(from.worldRotation);
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolution?: IFK,
    ): ((point: IAutoMovieVector3) => IAutoMovieVector3) => {
      const to: IAutoMovieResolvedBone = HumanTrunk.resolve(
        body,
        posture,
        undefined,
        resolution,
        HumanBoneGroups.CHEST,
      ).get("chest")!;
      const rotation: ReturnType<typeof AutoMovieEngineQuaternion.multiply> =
        AutoMovieEngineQuaternion.multiply(to.worldRotation, inverse);
      return (point: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          to.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(point, from.worldPosition),
          ),
        );
    };
  }

  /*
   * The midpoint of the two shoulder joints on a posture, world metres.
   * Parameter body: The body.
   * Parameter posture: The posture, as written so far.
   * Parameter resolution: Optional current-person FK source borrowed for this raw
   * authored-trunk observation.
   * Returns: The point.
   */
  export function shoulders(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IFK,
  ): IAutoMovieVector3 {
    const bones: ReturnType<typeof HumanTrunk.resolve> = HumanTrunk.resolve(
      body,
      posture,
      undefined,
      resolution,
      HumanBoneGroups.SHOULDERS,
    );
    return AutoMovieEngineVector3.lerp(
      bones.get("leftUpperArm")!.worldPosition,
      bones.get("rightUpperArm")!.worldPosition,
      0.5,
    );
  }

  /*
   * Where the wrist stands when a hand surface lies on a place.
   * Parameter body: The body.
   * Parameter side: The hand.
   * Parameter place: The point, the direction the surface faces and where the
   * fingers point.
   * Parameter surface: The hand surface; the palm when absent.
   * Parameter shape: The hand's shape; flat when absent.
   * Returns: The wrist's point, world metres.
   */
  export function wrist(
    body: IAutoMovieMotionHumanBody,
    side: AutoMovieHumanSide,
    place: IAutoMovieMotionHumanPlaced.IWristPlace,
    surface: IAutoMovieMotionHumanHand.Surface = "palm",
    shape: IAutoMovieMotionHumanHand.Shape = "flat",
  ): IAutoMovieVector3 {
    return HumanHand.reach(
      body,
      side,
      surface,
      {
        point: place.point,
        normal: place.facing,
        forward: place.forward,
      },
      shape,
    ).point;
  }

  /*
   * The root that puts a point of the resting body at a world point under a
   * posture's turn.
   * Parameter posture: The heading, the pitch and the roll.
   * Parameter rest: The point in the resting body's frame, as `IHumanBody.rest`
   * gives a joint.
   * Parameter point: Where it must stand, world metres.
   * Returns: The root.
   */
  export function root(
    posture: Pick<IAutoMovieMotionHumanPosture, RootPosture>,
    rest: IAutoMovieVector3,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      point,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        rest,
      ),
    );
  }

  /*
   * The resting midpoint of the two shoulder joints, in the resting body's
   * frame.
   * Parameter body: The body.
   * Returns: The point `root` takes as a pivot.
   */
  export function girdle(
    body: Pick<IAutoMovieMotionHumanBody, "rest">,
  ): IAutoMovieVector3 {
    return AutoMovieEngineVector3.lerp(
      body.rest.get("leftUpperArm")!,
      body.rest.get("rightUpperArm")!,
      0.5,
    );
  }

  /*
   * The trunk's forward pitch at which the shoulders stand a given height above
   * the hips.
   * Parameter body: The body.
   * Parameter rise: The shoulders' height above the hips, metres; negative when the
   * hips stand higher.
   * Returns: Degrees: 0 near the standing trunk, 90 near the level one, more
   * with the hips above the shoulders. A rise past the trunk's length gives
   * the pitch of the nearest end.
   */
  export function pitch(
    body: Pick<IAutoMovieMotionHumanBody, "rest">,
    rise: number,
  ): number {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      girdle(body),
      body.rest.get("hips")!,
    );
    const length: number = Math.hypot(d.y, d.z);
    return (
      ((Math.acos(Math.min(1, Math.max(-1, rise / length))) -
        Math.atan2(d.z, d.y)) *
        180) /
      Math.PI
    );
  }
}

/*
 * The alternatives of `RootPosture`'s site.
 */
type RootPosture = "yaw" | "pitch" | "roll";

/*
 * The alternatives of `GridPosture`'s site.
 */
type GridPosture = "root" | "yaw" | "pitch" | "roll";

/*
 * Genuine current-person exact FK source borrowed only by actual observations.
 */
type IFK = Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2];

/*
 * Genuine current-person ROM metadata forwarded without changing raw
 * authored-trunk policy.
 */
type IROM = Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3];
