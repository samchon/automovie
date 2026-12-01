import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanLeg,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";

/*
 * Leg primitives: a foot kept on the floor, and a foot lifted and set down
 * somewhere else.
 *
 * A foot is a placement of its ankle and its rotation (HumanFoot), and
 * the leg is an effector goal solved by inverse kinematics. A planted foot
 * declares its toes' joint as the goal's contact, so where the ankle cannot
 * hold the foot flat the heel rises about the ball and the foot does not slide
 * (`humanFootHeelOff`). The knee bends over the foot: its hint is ahead of the
 * knee's rest place along the foot's own heading (Perry and Burnfield, Gait
 * Analysis, 2nd ed.).
 */

/*
 * A foot on its way from one placement to another: the ankle on the straight
 * line between them raised by `4 c s (1 - s)`, a parabola that leaves and
 * lands at the floor and peaks at the clearance `c` half way, and the
 * rotation turned by spherical interpolation.
 * Parameter from: The placement at progress 0.
 * Parameter to: The placement at progress 1.
 * Parameter clearance: The ankle's greatest rise, metres.
 * Parameter progress: How far along, in [0, 1].
 * Returns: The placement.
 */
export function humanLegArc(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
  progress: number,
): IAutoMovieMotionHumanFoot.IPlacement {
  const s: number = Math.min(1, Math.max(0, progress));
  return {
    ankle: swingAnkle(from.ankle, to.ankle, clearance, s),
    rotation: AutoMovieEngineQuaternion.slerp(from.rotation, to.rotation, s),
  };
}

/*
 * Prepare repeated actual progress reads of one fixed foot swing.
 * Parameter from: The unchanged departure placement, borrowed for this reader.
 * Parameter to: The unchanged landing placement, borrowed for this reader.
 * Parameter clearance: The unchanged greatest ankle rise, metres.
 * Returns: Fresh ankle and rotation at every actual share, clamped exactly as
 * arc.
 */
export function prepareHumanLegArc(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
): (progress: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const turn: ReturnType<typeof AutoMovieEngineQuaternion.prepareSlerp> =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const ankle: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> = AutoMovieEngineVector3.prepareLerp(
    from.ankle,
    to.ankle,
  );
  return (progress: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const s: number = Math.min(1, Math.max(0, progress));
    return { ankle: raised(ankle(s), clearance, s), rotation: turn(s) };
  };
}

/*
 * The limb goal that puts a foot on a placement.
 * Parameter body: The body.
 * Parameter posture: The posture whose root carries the knee's rest place.
 * Parameter side: The leg.
 * Parameter placement: The foot's placement.
 * Parameter planted: Whether the foot bears on the floor.
 * Returns: The goal.
 */
export function humanLegGoal(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
): IAutoMovieHumanLimbGoal {
  const point: IAutoMovieVector3 = placement.ankle;
  const rotation: IAutoMovieQuaternion = placement.rotation;
  return goalAt(
    body,
    posture,
    side,
    point,
    rotation,
    planted,
    humanFootHeading(placement.rotation),
  );
}

/*
 * Prepare an unchanged foot placement for current root-dependent leg goals.
 * Parameter body: The unchanged body supplying the knee and toe rest geometry.
 * Parameter side: The leg.
 * Parameter placement: The unchanged ankle point and foot rotation, borrowed
 * without mutation.
 * Parameter planted: Whether every emitted goal bears on the floor.
 * Returns: A fresh goal with an actual current knee hint; point/rotation
 * retain goal's borrowed placement convention and contacts are fresh
 * vectors.
 */
export function prepareHumanLegGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
) => IAutoMovieHumanLimbGoal {
  const point: IAutoMovieVector3 = placement.ankle;
  const rotation: IAutoMovieQuaternion = placement.rotation;
  const read: ReturnType<typeof placementReader> = placementReader(
    body,
    side,
    rotation,
    planted,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  ): IAutoMovieHumanLimbGoal => read(posture, point, rotation, planted);
}

/*
 * Prepare fixed foot-rotation geometry for varying ankle and bearing goals.
 * Parameter body: The unchanged body supplying rest knee/toe geometry.
 * Parameter side: The leg.
 * Parameter rotation: The copied fixed quaternion values used only when every
 * current component matches by Object.is.
 * Returns: A reader of actual posture/root/yaw, ankle/rotation placement and
 * bearing. Goals/contacts are fresh while ankle/rotation retain goal's
 * borrowed-reference convention; a changed rotation uses ordinary cold goal
 * geometry.
 */
export function prepareHumanLegPlacement(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  placement: IAutoMovieMotionHumanFoot.IPlacement,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const read: ReturnType<typeof placementReader> = placementReader(
    body,
    side,
    rotation,
  );
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    placement: IAutoMovieMotionHumanFoot.IPlacement,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal =>
    read(posture, placement.ankle, placement.rotation, planted);
}

/*
 * A leg whose foot follows a placement.
 * Parameter props: The movement.
 * Returns: The primitive, on the leg's channel.
 */
export function placeHumanLeg(
  props: IAutoMovieMotionHumanLeg.IPlace,
): IAutoMovieMotionHumanPrimitive {
  const limb: "leftLeg" | "rightLeg" = `${props.side}Leg`;
  return {
    channels: [limb],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => ({
      ...posture,
      limbs: {
        ...posture.limbs,
        [limb]: humanLegGoal(
          props.body,
          posture,
          props.side,
          props.placement(posture, seconds),
          props.planted(seconds),
        ),
      },
    }),
  };
}

/*
 * A foot kept planted on one placement between two instants.
 * Parameter body: The body.
 * Parameter clock: The action's clock.
 * Parameter side: The leg.
 * Parameter window: The instants the plant starts and ends at.
 * Parameter at: Where the foot stands.
 * Returns: The primitive.
 */
export function humanLegPlant(
  body: IAutoMovieMotionHumanBody,
  clock: IAutoMovieMotionClock,
  side: AutoMovieHumanSide,
  window: readonly [string, string],
  at: IAutoMovieMotionHumanFoot.IPlacement,
): IAutoMovieMotionHumanPrimitive {
  const primitive: IAutoMovieMotionHumanPrimitive = placeHumanLeg({
    body,
    side,
    from: clock.at(window[0]),
    to: clock.at(window[1]),
    placement: (): IAutoMovieMotionHumanFoot.IPlacement => at,
    planted: (): boolean => true,
  });
  return { ...primitive, reads: ["root", `${side}Leg`] };
}

/*
 * The original ankle interpolation and parabolic lift, with unchanged grouping.
 */
function swingAnkle(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  clearance: number,
  share: number,
): IAutoMovieVector3 {
  return raised(AutoMovieEngineVector3.lerp(from, to, share), clearance, share);
}

/*
 * Raise only a genuine fresh interpolation result with the original parabola.
 */
function raised(
  ankle: IAutoMovieVector3,
  clearance: number,
  share: number,
): IAutoMovieVector3 {
  ankle.y = ankle.y + 4 * clearance * share * (1 - share);
  return ankle;
}

/*
 * The same borrowed placement, current knee and optional fresh contact goal
 * fields.
 */
function formed(
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3 | undefined,
): IAutoMovieHumanLimbGoal {
  return {
    point,
    rotation,
    bend,
    ...(contact === undefined ? {} : { planted: true, contact }),
  };
}

/*
 * Original cold heading, current knee and actual bearing-contact admission
 * order.
 */
function goalAt(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
  heading: number = humanFootHeading(rotation),
): IAutoMovieHumanLimbGoal {
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.knee(
    body,
    posture,
    side,
    heading,
  );
  return formed(
    point,
    rotation,
    bend,
    planted ? humanFootOffset(body, side, "mtp") : undefined,
  );
}

/*
 * Genuine fixed-rotation producer shared by both actual prepared-placement
 * APIs.
 */
function placementReader(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fixed: IAutoMovieQuaternion,
  mayPlant: boolean = true,
): (
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  point: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
) => IAutoMovieHumanLimbGoal {
  const x: number = fixed.x;
  const y: number = fixed.y;
  const z: number = fixed.z;
  const w: number = fixed.w;
  const knee: ReturnType<typeof AutoMovieMotionHumanBend.prepareKnee> =
    AutoMovieMotionHumanBend.prepareKnee(body, side, humanFootHeading(fixed));
  const contact: IAutoMovieVector3 | undefined = mayPlant
    ? humanFootOffset(body, side, "mtp")
    : undefined;
  return (
    posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    planted: boolean,
  ): IAutoMovieHumanLimbGoal => {
    if (
      !Object.is(rotation.x, x) ||
      !Object.is(rotation.y, y) ||
      !Object.is(rotation.z, z) ||
      !Object.is(rotation.w, w)
    )
      return goalAt(body, posture, side, point, rotation, planted);
    const bend: IAutoMovieVector3 = knee(posture);
    return formed(
      point,
      rotation,
      bend,
      planted && contact !== undefined ? { ...contact } : undefined,
    );
  };
}
