import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import { prepareHumanShapeBlend } from "../../internal/pose-shape-blend/prepareHumanShapeBlend";
import { HumanSwingLeapData } from "./HumanSwingLeapData";
import { prepareShankTilt } from "./prepareShankTilt";
import { prepareUnloadedFoot } from "../../internal/foot-support/prepareUnloadedFoot";

/*
 * Leap off a moving swing seat: the pelvis leaves with the velocity of the
 * seat's point under it at the action's start and follows the projectile under
 * standard gravity until it is `LAND` of its standing height above the ground,
 * while the seated posture unfolds toward standing and each ankle swings from
 * where the seat held it to the ground under its knee, the foot turning with
 * its shank so the ankle keeps its angle until it comes flat on landing. The
 * feet then bear flat where they landed and the pelvis rises to standing over
 * them in `SETTLE`.
 * Parameter context: The seated entry on the moving seat and the ground's height.
 * Returns: The flight, touchdown and settle.
 * When the pelvis starts below its landing height.
 */
export function HumanSwingLeap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.ISwingLeapParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const ground: number = context.params.ground ?? 0;
  const start: IAutoMovieMotionHumanPosture = context.entry.posture;

  // The posture's root is the skeleton's origin; the pelvis flies, and the
  // root follows it by the pelvis's rest offset turned by the posture.
  const standing: number = body.rest[AutoMovieEngineBoneIndex.hips]!.y;
  const entered: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const pelvis: IAutoMovieVector3 =
    entered[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const rest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;

  // The release velocity: the velocity of the seat's material point under
  // the pelvis, a point rigid with the seat's displayed frame.
  const seat: IAutoMovieRigidTransform = context
    .prop(context.params.on)
    .frame(context.offset);
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(seat.rotation),
    AutoMovieEngineVector3.subtract(pelvis, seat.position),
  );
  // The seat point's velocity at the release, read by the frame owner from
  // the seat's displayed motion (`AutoMovieMotionHumanFrame.prepareSample`).
  const velocity: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareSample(
    context,
    {
      target: {
        type: "offset",
        of: { type: "root", entity: context.params.on },
        transform: {
          position: local,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    },
  )(0).velocity;
  const landing: number = ground + HumanSwingLeapData.LAND * standing;
  const flight: number = HumanSwingLeap.flight(
    pelvis.y,
    velocity.y,
    landing,
    context.params.on,
  );
  const end: number = flight + HumanSwingLeapData.SETTLE;
  const flown: (t: number) => IAutoMovieVector3 = prepareFlown(
    pelvis,
    velocity,
  );
  const touchdown: IAutoMovieVector3 = flown(flight);

  // Each ankle's place from the pelvis: as the seat held it, and at
  // touchdown on the ground under its knee, so the shank stands upright as
  // the foot lands flat and the knee gives above it.
  const heading: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    HumanSwingLeapData.UP,
  )(start.yaw);
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    heading,
    {
      x: 0,
      y: 0,
      z: 1,
    },
  );
  const flat: IAutoMovieQuaternion = heading;
  const drop: number = touchdown.y - ground - body.measure.ankleHeight;
  const ahead: number = Math.sqrt(
    Math.max(0, body.measure.thigh ** 2 - (drop - body.measure.shank) ** 2),
  );
  const left: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    HumanSwingLeapData.UP,
    facing,
  );
  const tilting: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(left);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const tiltOf: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    facing: IAutoMovieVector3,
  ) => number = prepareShankTilt(body);
  const unloaded: (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    weight?: number,
  ) => IAutoMovieHumanLimbGoal = prepareUnloadedFoot(body);
  // Each side's place from the pelvis as the seat held it and at touchdown, the
  // foot's turn as the seat held it and the lean of its shank there.
  function prepareSide(
    leg: `${AutoMovieHumanSide}Leg`,
    upperArm: `${AutoMovieHumanSide}UpperArm`,
    sign: 1 | -1,
    foot: number,
  ): ISide {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      left,
      sign * body.measure.hipHalfWidth,
    );
    const seated: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      entered[foot]!.worldPosition,
      pelvis,
    );
    const hanging: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      {
        ...AutoMovieEngineQuaternion.rotateVector(
          heading,
          AutoMovieEngineVector3.subtract(body.rest[foot]!, rest),
        ),
        y: -drop,
      },
      AutoMovieEngineVector3.scale(facing, ahead),
    );
    return {
      leg,
      upperArm,
      offset,
      seated,
      hanging,
      unfolding: AutoMovieEngineVector3.prepareLerp(seated, hanging),
      turned: entered[foot]!.worldRotation,
      tilt: tiltOf(
        AutoMovieEngineVector3.add(pelvis, offset),
        AutoMovieEngineVector3.add(pelvis, seated),
        facing,
      ),
    };
  }
  const sides: ISide[] = [
    prepareSide("leftLeg", "leftUpperArm", 1, AutoMovieEngineBoneIndex.leftFoot),
    prepareSide(
      "rightLeg",
      "rightUpperArm",
      -1,
      AutoMovieEngineBoneIndex.rightFoot,
    ),
  ];
  // The knee leads the ankle by a thigh's length along the facing, and the
  // ankle never sinks below its height over the ground.
  const knee: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    facing,
    body.measure.thigh,
  );
  const floor: number = ground + body.measure.ankleHeight;
  const rise: number = ground + standing - landing;
  // The arms and hands let go as the entry shows them: the ride held the
  // chains by goals its posture's joints do not carry, so the leap unfolds
  // them from the displayed angles, not from the posture's.
  const released: IAutoMovieMotionHumanPosture["joints"] = { ...start.joints };
  for (const joint of context.entry.pose.joints)
    if (HumanSwingLeapData.ARM.test(joint.bone))
      released[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  const targets: Record<string, readonly [number, number, number]> = {};
  for (const [bone, angles] of Object.entries(released))
    if (angles !== undefined) targets[bone] = angles;
  const fold = prepareHumanShapeBlend({}, targets);
  const contacts: IAutoMovieMotionHumanContactWindow[] = (
    ["left", "right"] as const
  ).map(
    (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
      part: `${side}Foot`,
      kind: "plant",
      start: flight / end,
      end: 1,
      support: { kind: "ground", height: ground },
    }),
  );
  return {
    end: end,
    events: [
      { name: "release", time: 0 },
      { name: "touchdown", time: flight },
    ],
    contacts,
    physicalWindow: null,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const held: number = Math.max(0, Math.min(end, t));
      const unfold: number = flight > 0 ? share(held / flight) : 1;
      const joints: IAutoMovieMotionHumanPosture["joints"] = fold(1 - unfold);
      // The arms open out for the landing, clear of the thighs the knees
      // bring forward as they give.
      for (const side of sides) {
        const arm: readonly [number, number, number] = joints[
          side.upperArm
        ] ?? [0, 0, 0];
        joints[side.upperArm] = [
          arm[0],
          arm[1] + HumanSwingLeapData.OPEN * unfold,
          arm[2],
        ];
      }
      // Settling, the pelvis rises to standing over the feet.
      const settled: number = share((held - flight) / HumanSwingLeapData.SETTLE);
      const hips: IAutoMovieVector3 =
        held < flight
          ? flown(held)
          : {
              ...AutoMovieEngineVector3.add(
                touchdown,
                AutoMovieEngineVector3.scale(facing, ahead * settled),
              ),
              y: landing + rise * settled,
            };
      const turn: IAutoMovieMotionHumanPosture = {
        ...start,
        pitch: start.pitch * (1 - unfold),
        roll: start.roll * (1 - unfold),
      };
      const root: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        hips,
        AutoMovieEngineQuaternion.rotateVector(humanPostureHeading(turn), rest),
      );

      // Each ankle unfolds from where the seat held it to its landing place
      // and from touchdown stays where it landed. In the air the foot turns
      // with its shank, so the ankle keeps the angle the seat gave it, and
      // it comes flat as it lands.
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      for (const side of sides) {
        const free: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          held < flight ? hips : touchdown,
          side.unfolding(unfold),
        );
        const point: IAutoMovieVector3 = {
          ...free,
          y: Math.max(free.y, floor),
        };
        const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          hips,
          side.offset,
        );
        const leg: IAutoMovieHumanLimbGoal = {
          point,
          bend: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.prepareLerp(hips, point)(0.5),
            knee,
          ),
          rotation:
            held >= flight
              ? flat
              : AutoMovieEngineQuaternion.prepareSlerp(
                  AutoMovieEngineQuaternion.multiply(
                    tilting(tiltOf(hip, point, facing) - side.tilt),
                    side.turned,
                  ),
                  flat,
                )(unfold),
          ...(held >= flight ? { planted: true } : {}),
        };
        // In the air the foot bears nothing.
        limbs[side.leg] = held >= flight ? leg : unloaded(hip, leg);
      }
      return {
        root,
        yaw: start.yaw,
        pitch: turn.pitch,
        roll: turn.roll,
        joints,
        limbs,
      };
    },
  };
}
/*
 * The projectile the pelvis follows from the release under standard gravity.
 * Parameter pelvis: The pelvis at the release, world metres.
 * Parameter velocity: Its velocity there, metres per second.
 * Returns: A reader of the pelvis at a second from the release.
 */
function prepareFlown(
  pelvis: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  return (t: number): IAutoMovieVector3 => ({
    x: pelvis.x + velocity.x * t,
    y:
      pelvis.y +
      velocity.y * t -
      (AutoMovieEngineGravity.STANDARD * t * t) / 2,
    z: pelvis.z + velocity.z * t,
  });
}

/*
 * One side of the leap: the keys of its limb and upper arm, the offset of its
 * hip from the pelvis, its ankle's place from the pelvis as the seat held it
 * and at touchdown, the foot's turn the seat gave it and the lean of its shank
 * there.
 */
interface ISide {
  leg: `${AutoMovieHumanSide}Leg`;
  upperArm: `${AutoMovieHumanSide}UpperArm`;
  offset: IAutoMovieVector3;
  seated: IAutoMovieVector3;
  hanging: IAutoMovieVector3;
  unfolding: (ratio: number) => IAutoMovieVector3;
  turned: IAutoMovieQuaternion;
  tilt: number;
}

/*
 * Vertical flight admission and timing for the displayed swing release.
 */
export namespace HumanSwingLeap {
  /*
   * Solve the later root of y0 + vy t − g t² / 2 = landing in seconds.
   */
  export function flight(
    height: number,
    speed: number,
    landing: number,
    on: string,
  ): number {
    const rise: number = height - landing;
    if (rise < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "on",
        value: on,
        feasible: null,
        reason: `the pelvis at ${height.toFixed(3)} m is below the ${landing.toFixed(3)} m the leap lands at`,
        fix: "leap from higher in the swing",
      });
    const g: number = AutoMovieEngineGravity.STANDARD;
    const root: number = Math.sqrt(speed * speed + 2 * g * rise);
    return speed < 0 ? (2 * rise) / (root - speed) : (speed + root) / g;
  }
}
