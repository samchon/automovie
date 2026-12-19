import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreMath,
  AutoMovieCorePhysicalBalance,
  AutoMovieCoreVector3,
  type AutoMovieCorePhysicalBalanceTypes,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanImpulse,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { prepareReadHumanFoot } from "../../foot-support/prepareReadHumanFoot";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanFrameReader } from "../../reference-frames/prepareHumanFrameReader";
import type { IAnswerForceSpan } from "./IAnswerForceSpan";

/**
 * A body's answer to a push on its two planted feet: the push recovery IHMC's
 * walking controller (201903_Stable) lays from the state just after it
 * (`AutoMovieCorePhysicalBalance.prepareDisturbanceSpan`), read from the
 * posture the push meets.
 *
 * The span's inputs are the body's own: its centre of mass and mass from its
 * mass model, the pendulum's rate `sqrt(g / z)` from the centre's height over
 * the soles (the linear inverted pendulum IHMC's `omega0` is), and each foot's
 * outline as the hull of its bearing points in a sole frame on its ankle and
 * heading. A foot steps at most the body's step length (`step.length`, Grieve
 * and Gear 1966) from where it stood. The leg's reach from its hip is not
 * stated: the span reads it at the hip's height when the foot lands, which
 * the stepping body lowers, and the standing height would leave a nearly
 * straight leg no reach at all. The push is the stated impulse, or the sum
 * of the film's impulses that land at the answer's start, over the mass, or
 * the stated speed away from what pushes; the vertical part leaves
 * the pendulum's height unchanged and is not read. The body stood before it,
 * so the authored capture point is the centre at the push, at rest.
 *
 * @param context The performer.
 * @param props The answer's impulse or push.
 * @param posture The posture the push meets.
 * @param at The action second of the push.
 * @param path The operation's address.
 * @returns The span, its push second at `at`, and the centre it starts from.
 */
export function measureAnswerForce(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanForce.IRespond, "impulse" | "push">,
  posture: IAutoMovieMotionHumanPosture,
  at: number,
  path: string,
): IAutoMovieResult<IAnswerForceSpan, IAutoMovieMotionError, null> {
  const { body } = context;
  const refuse = (
    field: string,
    value: unknown,
    reason: string,
    fix: string,
  ): ReturnType<typeof refuseHumanMotion> =>
    refuseHumanMotion(
      {
        kind: "parameter",
        performer: context.subject,
        axis: `${path}.props.${field}`,
        value,
        reason,
        fix,
      },
      context.offset + at,
    );
  if (props.impulse !== undefined && props.push !== undefined)
    return refuse(
      "push",
      props.push,
      "an answer takes one push, stated as an impulse or as a speed",
      "state either the impulse or the push",
    );
  // Unstated, the push is the film's impulses that land at the answer's start.
  const landed: number = context.offset + at;
  const impulse: IAutoMovieVector3 | undefined =
    props.impulse ?? (props.push !== undefined ? undefined : (context.forces?.(at, Infinity) ?? [])
      .filter((force: IAutoMovieMotionHumanForce): force is IAutoMovieMotionHumanImpulse =>
        force.kind === "impulse" && force.time === landed)
      .reduce<IAutoMovieVector3 | undefined>(
        (sum: IAutoMovieVector3 | undefined, force: IAutoMovieMotionHumanImpulse): IAutoMovieVector3 =>
          sum === undefined ? force.impulse : AutoMovieCoreVector3.add(sum, force.impulse),
        undefined,
      ));
  if (impulse === undefined && props.push === undefined)
    return refuse(
      "impulse",
      undefined,
      "no push is stated and no impulse of the film lands on the body at the answer's start",
      "state the impulse or the push speed, or start the answer when the film's impulse lands",
    );
  if (
    props.push !== undefined &&
    !(props.push.speed > 0 && Number.isFinite(props.push.speed))
  )
    return refuse(
      "push.speed",
      props.push.speed,
      "a push gives the body a positive, finite speed",
      "give metres per second above zero",
    );
  for (const side of SIDES)
    if (posture.limbs[`${side}Leg`]?.planted !== true)
      return refuseHumanMotion(
        {
          kind: "base",
          performer: context.subject,
          axis: `${path}.props.start`,
          value: side,
          reason: `the ${side} foot is not planted when the push arrives, and a recovery step starts on two planted feet`,
          fix: "answer the push while standing on both feet",
        },
        context.offset + at,
      );

  const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    prepareResolveHumanPosture(body)(posture);
  if (solved.admission?.success === false) return solved.admission;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(solved.pose);
  const feet: ReturnType<ReturnType<typeof prepareReadHumanFoot>> =
    prepareReadHumanFoot(body)(bones);
  const center: IAutoMovieVector3 =
    AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      body.massModel,
    )(bones);
  const soles: Record<AutoMovieHumanSide, IAutoMovieVector3[]> = {
    left: feet.base(["left"]),
    right: feet.base(["right"]),
  };
  const floor: number = Math.min(
    ...soles.left.map((p: IAutoMovieVector3): number => p.y),
    ...soles.right.map((p: IAutoMovieVector3): number => p.y),
  );
  const height: number = center.y - floor;
  if (!(height > 0))
    return refuse(
      "start",
      height,
      "the centre of mass does not stand over the soles",
      "answer the push while standing",
    );
  const gravity: number = AutoMovieCoreGravity.STANDARD;
  const omega: number =
    AutoMovieCoreKinematics.resolveAutoMovieCenterOfMassFrequency(
      height,
      gravity,
    );
  const mass: number = body.massModel.mass;

  // The push's change of the centre's velocity, level.
  let jump: IAutoMovieVector3;
  if (impulse !== undefined) jump = level(impulse, 1 / mass);
  else {
    const speed: number = props.push!.speed;
    let away: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      humanFrameForward(posture.yaw),
      -1,
    );
    if (props.push!.from !== undefined) {
      const from: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrameReader>>["at"]> =
        prepareHumanFrameReader(context, props.push!.from)().at(at);
      if (!from.success) return from;
      const gap: IAutoMovieVector3 = level(
        AutoMovieCoreVector3.subtract(center, from.value.position),
        1,
      );
      const length: number = AutoMovieCoreVector3.length(gap);
      if (length < 1e-9)
        return withContactWarnings(
          refuse(
            "push.from",
            from.value.position,
            "what pushes stands right above or below the centre of mass, so it gives no level direction",
            "push from a place beside the body",
          ),
          from,
        );
      away = AutoMovieCoreVector3.scale(gap, 1 / length);
    }
    jump = AutoMovieCoreVector3.scale(away, speed);
  }

  // Each foot's sole frame on its ankle and heading.
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieCoreMath.prepareConvexHull2D();
  const spanFeet: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] = [];
  const ankles: Record<AutoMovieHumanSide, IAutoMovieVector3> =
    {} as Record<AutoMovieHumanSide, IAutoMovieVector3>;
  for (const side of SIDES) {
    const ankle: IAutoMovieVector3 =
      bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!.worldPosition;
    ankles[side] = ankle;
    const forward: IAutoMovieVector3 = humanFrameForward(
      humanFootHeading(
        posture.limbs[`${side}Leg`]!.rotation ?? context.entry.feet[side].rotation,
      ),
    );
    const left: IAutoMovieVector3 = { x: forward.z, y: 0, z: -forward.x };
    const outline: IAutoMovieVector3[] = hull(soles[side]);
    if (outline.length < 3)
      return refuse(
        "start",
        side,
        `the ${side} sole bears on fewer than three points`,
        "stand flat on both feet",
      );
    spanFeet.push({
      bone: `${side}Foot`,
      side,
      frame: {
        origin: { x: ankle.x, z: ankle.z },
        forward: { x: forward.x, z: forward.z },
      },
      polygon: outline.map(
        (p: IAutoMovieVector3): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanFootPolygonItem => {
          const d: IAutoMovieVector3 = level(
            AutoMovieCoreVector3.subtract(p, ankle),
            1,
          );
          return {
            x: AutoMovieCoreVector3.dot(d, forward),
            y: AutoMovieCoreVector3.dot(d, left),
          };
        },
      ),
    });
  }
  const step: IAutoMovieMotionHumanDefault.INumbered = defaultsNumber(context, {
    key: "step.length",
  });
  const span: AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanResult =
    AutoMovieCorePhysicalBalance.prepareDisturbanceSpan({
      seconds: at,
      center,
      velocity: jump,
      omega,
      mass,
      gravity,
      feet: spanFeet,
      authored: {
        position: { x: center.x, z: center.z },
        velocity: { x: 0, z: 0 },
      },
      maximumStep: step.value,
      floor,
    });
  return {
    success: true,
    value: { span, center, ankles, push: at, defaults: [step.use] },
  };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];

/** A vector's level part, scaled. */
function level(vector: IAutoMovieVector3, scale: number): IAutoMovieVector3 {
  return { x: vector.x * scale, y: 0, z: vector.z * scale };
}
