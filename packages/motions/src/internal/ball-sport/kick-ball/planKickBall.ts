import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanWeapon } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { readBallStrikeDirection } from "../readBallStrikeDirection";
import { KICK_FOOT_PEAK } from "./KICK_FOOT_PEAK";
import { KICK_IMPACT } from "./KICK_IMPACT";
import { KICK_SWING } from "./KICK_SWING";
import type { KickPhase } from "./KickPhase";
import { UPRIGHT } from "./UPRIGHT";
import { prepareKick } from "./prepareKick";
import { prepareKickLaunch } from "./prepareKickLaunch";

/**
 * Plan a standing instep kick of a lying ball: the kicking foot's instep is
 * driven through the back of the ball along the kick's line
 * (`AutoMovieMotionHumanWeapon.strike`), and the ball leaves with the
 * authored velocity when one is given (`AutoMovieMotionHumanCustody.strike`).
 *
 * The contact point is computed once here: the ball's surface point behind its
 * centre along the level line from the centre to the target (the heading when
 * none), its outward normal pointing back along that line.
 */
export function planKickBall(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanKickBall.IParams = context.params;
  for (const axis of ["backswing", "followThrough", "recovery"] as const)
    if (!(p[axis] > 0))
      return refuseHumanMotion({
        kind: "parameter",
        axis,
        value: p[axis],
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `a kick's ${axis} lasts a positive time`,
        fix: `give ${axis} in seconds above 0`,
      }, context.entry.time);
  if (p.speed !== undefined && !(p.speed > 0))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "speed",
      value: p.speed,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "m/s",
        open: "minimum",
      },
      reason: "a launched ball leaves at a positive speed",
      fix: "give a speed above 0, or omit it for a contact-only kick",
    }, context.entry.time);
  if (p.lift !== undefined && (!(p.lift >= 0) || p.speed === undefined))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "lift",
      value: p.lift,
      reason:
        p.speed === undefined
          ? "a lift is read only with the launch speed"
          : "a kicked ball's lift is not negative",
      fix:
        p.speed === undefined
          ? "give the launch speed with the lift, or omit the lift"
          : "give a lift of 0 or more",
    }, context.entry.time);
  const read: ReturnType<typeof readHumanPropBinding> =
    readHumanPropBinding(context, p.ball);
  if (!read.success) return read;
  const reader: IAutoMovieMotionHumanPropReader = read.value;
  const shape: IAutoMoviePhysicalShape | undefined = reader.prop.shapes?.[0];
  if (shape?.kind !== "sphere")
    return refuseHumanMotion({
      kind: "affordance",
      axis: "ball",
      value: p.ball,
      reason: "a kicked ball needs a spherical collider",
      fix: "kick a ball prop whose first shape is its sphere",
    }, context.entry.time);
  const foot: AutoMovieHumanSide = p.foot ?? "right";

  // The ball's centre, read live, and the level line it is kicked along,
  // read at the act's start.
  const centre: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "root", entity: p.ball },
    transform: {
      position: shape.transform.position,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const direction: ReturnType<typeof readBallStrikeDirection> = readBallStrikeDirection(
    context,
    centre,
    p.target,
    0,
    shape.radius,
    "kick",
  );
  if (!direction.success) return withContactWarnings(direction, read);
  const line: IAutoMovieVector3 = direction.value;
  const behind: (distance: number) => IAutoMovieMotionFrameTarget = (
    distance: number,
  ): IAutoMovieMotionFrameTarget => ({
    type: "offset",
    of: centre,
    transform: {
      position: AutoMovieCoreVector3.scale(line, -distance),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    axes: "world",
  });
  // The line fixes the contact and velocity. The foot's long axis points
  // down and in at impact, independent of the ball's own spin.
  const surface: IAutoMovieMotionFrameTarget = {
    type: "aimed",
    at: behind(shape.radius),
    toward: behind(2 * shape.radius),
    roll: UPRIGHT,
  };
  // Undo the line frame's quarter turn, turn the target to oppose the
  // instep and incline it inward (Asai et al., WCSF 2023, O114, 50 degrees).
  // The nominal toe-down pitch uses the 30-degree setup of Sasadai et al.
  // (P-239, Table 1) as a pose guide. The study measured ankle flexion.
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
    AutoMovieCoreQuaternion.prepareFromEuler()({
      order: "ZXY",
      z: 180 + (foot === "right" ? 50 : -50),
      x: -30,
      y: 0,
    }),
  );
  const contact: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: surface,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation },
  };

  const clock: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    | "backswing"
    | "strokeStart"
    | "stroke"
    | "strokeEnd"
    | "start"
    | "end"
    | "ready"
    | "relax"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        { name: "backswing", length: p.backswing, event: false },
        { name: "strokeStart", length: KICK_SWING },
        { name: "stroke", length: p.followThrough },
        { name: "strokeEnd", length: p.recovery },
      ],
      names: { start: "ready", end: "relax" },
    },
  );
  if (!clock.success) return withContactWarnings(clock, read, direction);
  const phases: typeof clock.value = clock.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const effector: IAutoMovieMotionHumanEffector = {
    type: "foot",
    side: foot,
    point: "instep",
  };
  // The support knee bends into the kick. Take the aligned ankle's reach
  // deficit as the dip, then let the strike check the leg from that hip.
  const reach: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> =
    AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: `${foot}Leg`,
      side: foot,
      effector,
      target: contact,
      align: "contact",
    })(phases.time("stroke"));
  if (!reach.success) return withContactWarnings(reach, read, direction, clock);
  const support: ReturnType<typeof AutoMovieMotionHumanTrunk.crouch> =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: "end",
      rise: AutoMovieMotionHumanPhases.span(phases, "start", "stroke"),
      fall: AutoMovieMotionHumanPhases.span(phases, "stroke", "end"),
      depth: reach.value.step,
      legs: [foot === "left" ? "right" : "left"],
      pitch: 0,
    });
  if (!support.success)
    return withContactWarnings(support, read, direction, clock, reach);
  const lowered: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, support.value]);
  const motion: ReturnType<typeof AutoMovieMotionHumanWeapon.strike> =
    AutoMovieMotionHumanWeapon.strike(lowered, {
      phases,
      limb: `${foot}Leg`,
      effector,
      target: contact,
      outcome: { type: "land" },
      through: AutoMovieCoreQuaternion.rotateVector(
        AutoMovieCoreQuaternion.inverse(rotation),
        { x: 0, y: -1, z: 0 },
      ),
      peak: KICK_FOOT_PEAK,
      impact: KICK_IMPACT,
      start: "start",
      time: "stroke",
      end: "end",
      // The backswing: the knee bends with its point a thigh's length before
      // the kicking hip joint, at its height, the shank drawn back behind it.
      // The root is the rig origin on the floor, so the joint's rest place
      // over it lifts the point.
      windup: {
        bend: {
          type: "pole",
          target: {
            type: "offset",
            of: { type: "root" },
            transform: {
              position: AutoMovieCoreVector3.add(
                context.body.rest[
                  foot === "left"
                    ? AutoMovieCoreBoneIndex.leftUpperLeg
                    : AutoMovieCoreBoneIndex.rightUpperLeg
                ]!,
                { x: 0, y: 0, z: context.body.measure.thigh },
              ),
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      },
    });
  const { speed }: IAutoMovieMotionHumanKickBall.IParams = p;
  type KickInstant = KickPhase | "ready" | "relax" | "start" | "end";
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = speed === undefined
    ? prepareKick(context, {
        clocks: [phases],
        parts: [base, support, motion],
      })
    : prepareKickLaunch(context, {
        clocks: [phases],
        parts: [base, support, motion],
        operands: [{
          type: "custodyStrike",
          // The ball leaves the instep only after an admitted strike.
          get props(): IAutoMovieMotionHumanPartCustodyStrike<KickInstant>["props"] {
            return {
              prop: p.ball,
              effector,
              time: "stroke",
              aim: {
                type: "velocity",
                velocity: {
                  x: line.x * speed,
                  y: p.lift ?? 0,
                  z: line.z * speed,
                },
              },
            };
          },
        } satisfies IAutoMovieMotionHumanPartCustodyStrike<KickInstant>],
      });
  return withContactWarnings(prepared, read, direction, clock, reach);
}
