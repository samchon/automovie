import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHipJoints } from "../../posture/internal/hipJoints";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareWalkLegAnkleRange } from "../locomotion/walkLeg";
import type { IJumpStateLeg } from "./jumpState";
import type { IJumpStateState } from "./jumpState";
import { prepareHumanFrameFixedPoint } from "../../posture/internal/humanFramePreparePoint";
import { prepareHumanFrameLerp } from "../../posture/internal/humanFramePrepareLerp";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { humanFootRoll } from "../../posture/internal/humanFootRoll";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import { humanFootPitch } from "../../posture/internal/humanFootPitch";

/*
 * A jump's time in the air: the shape it holds between take-off and touchdown,
 * the knee hint its legs bend toward, and the turns it asks the performance's
 * flight pass for, with the hook that hands the rotation back
 * (`IHumanActionPlan.airborne`). Authored turns use that pass's staged default;
 * explicit physical mode instead solves angular momentum on the composed shape.
 * This declaration and handback own neither policy nor a conservation verdict.
 */

/*
 * Clinical coordinates varied by this free-flight law. All others are copied
 * from the achieved takeoff pose.
 */
export const JUMP_AIRBORNE_TRACKS: readonly AutoMovieHumanoidBone[] =
  Object.freeze([
    "leftUpperArm",
    "rightUpperArm",
    "leftLowerArm",
    "rightLowerArm",
    "leftUpperLeg",
    "rightUpperLeg",
    "leftLowerLeg",
    "rightLowerLeg",
    "leftFoot",
    "rightFoot",
    "leftToes",
    "rightToes",
  ] as const);

/*
 * What the airborne shape is drawn from.
 */
export interface IJumpAirborneShape {
  /*
   * The body whose hip height scales the existing free-foot arch.
   */
  body: IAutoMovieMotionHumanBody;

  /*
   * The foot that pushed off.
   */
  takeoff: AutoMovieHumanSide;

  /*
   * The actual achieved push endpoint; its leg geometry is in the root frame.
   */
  start: IJumpStateState;

  /*
   * The actual achieved touchdown endpoint in the same frame.
   */
  end: IJumpStateState;

  /*
   * The jump's heading, degrees about +Y.
   */
  heading: number;
}

/*
 * One immutable achieved-endpoint construction's reader of its actual
 * targets.
 */
export interface IJumpAirbornePrepared {
  /*
   * Original actual world target's reader at a root, of the flight's ratio.
   */
  (root: IAutoMovieVector3): (ratio: number) => IAutoMovieMotionHumanPosture;
}

/*
 * How far each free foot lifts above its straight path at mid-flight, hip
 * heights (provisional).
 */
const ARCH: number = 0.1;
/*
 * The least forward gap between the feet that reads as one foot ahead of the
 * other, metres: a nanometre, the walk's root-solve width (`walkReach`), under
 * which the gap is a rounding of side by side.
 */
const PASS_GAP: number = 1e-9;

interface IPrepareFixed {
  start: Pick<IJumpStateState, "root" | "joints" | "legs">;
  end: Pick<IJumpStateState, "joints" | "legs">;
}

/*
 * One fixed endpoint joint and its clinical difference, prepared once per
 * flight.
 */
interface IJointTrack {
  /*
   * The joint being interpolated.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * Clinical degrees at takeoff.
   */
  from: readonly [number, number, number];

  /*
   * Touchdown minus takeoff, clinical degrees.
   */
  delta: readonly [number, number, number];
}

/*
 * The point a leg's knee bends toward: ahead of the knee's rest place on the
 * body turned to the heading, at a yaw.
 * Parameter body: The body.
 * Parameter heading: The jump's heading, degrees.
 * Returns: The stage of a leg's side and its pole's heading, degrees, which
 * gives the pole's reader, world metres, at a root, world metres.
 */
export function prepareJumpAirborneKnee(
  body: IAutoMovieMotionHumanBody,
  heading: number,
): (
  side: AutoMovieHumanSide,
  yaw: number,
) => (root: IAutoMovieVector3) => IAutoMovieVector3 {
  const left: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameFixedPoint(
      heading,
      body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!,
    );
  const right: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameFixedPoint(
      heading,
      body.rest[AutoMovieEngineBoneIndex.rightLowerLeg]!,
    );
  return (
    side: AutoMovieHumanSide,
    yaw: number,
  ): ((root: IAutoMovieVector3) => IAutoMovieVector3) => {
    const lower: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      side === "left" ? left : right;
    const pole: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      prepareHumanFrameFixedPoint(yaw, { x: 0, y: 0, z: 1 });
    return (root: IAutoMovieVector3): IAutoMovieVector3 => pole(lower(root));
  };
}

/*
 * The airborne posture at a root and a share of the flight: the arms lowering
 * from the push's height, both forefeet uncurling, and each foot carried on a
 * minimum-jerk path between achieved endpoint states, lifted by a tenth of
 * hip height at mid-flight along the existing sine arch. Endpoint values are
 * shared; world COM and angular C1 are not established by this shape
 * interpolation.
 * Parameter shape: Fixed achieved endpoints, body dimensions and flight heading.
 * Returns: The stage of a world-metre root, which gives the posture's reader at
 * the flight's ratio in [0,1].
 */
export function prepareJumpAirborne(
  shape: IJumpAirborneShape,
): IJumpAirbornePrepared {
  const { body, heading }: IJumpAirborneShape = shape;
  const fixed: IPrepareFixed = structuredClone({
    start: {
      root: shape.start.root,
      joints: shape.start.joints,
      legs: shape.start.legs,
    },
    end: { joints: shape.end.joints, legs: shape.end.legs },
  });
  const archHeight: number = ARCH * body.measure.hipHeight;
  const tracks: IJointTrack[] = [];
  for (const bone of JUMP_AIRBORNE_TRACKS) {
    const from: readonly [number, number, number] = fixed.start.joints[
      bone
    ] ?? [0, 0, 0];
    const into: readonly [number, number, number] = fixed.end.joints[bone] ?? [
      0, 0, 0,
    ];
    tracks.push({
      bone,
      from,
      delta: [into[0] - from[0], into[1] - from[1], into[2] - from[2]],
    });
  }
  const turn: IAutoMovieQuaternion = humanFrameTurn(heading);
  // The pelvis keeps its takeoff articulation and heading throughout the
  // free shape. Translating its two hip origins preserves the current shanks.
  const hipOffsets: Record<AutoMovieHumanSide, IAutoMovieVector3> = prepareHipJoints(body)(
    { x: 0, y: 0, z: 0 },
    turn,
    fixed.start.joints.hips,
  );
  const ankleRange: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion = prepareWalkLegAnkleRange(body)(heading);
  const frame: IAutoMovieMotionHumanFrame = {
    origin: fixed.start.root,
    yaw: heading,
  };
  // One leg's stage of a root: its goal's reader at the path's ratio, the
  // arch's height and its part of the pass.
  function prepareLeg(
    start: IJumpStateLeg,
    end: IJumpStateLeg,
    hipOffset: IAutoMovieVector3,
    way: number,
  ): (
    root: IAutoMovieVector3,
  ) => (
    ratio: number,
    arch: number,
    passed: IAutoMovieVector3,
  ) => IAutoMovieHumanLimbGoal {
    const points: ReturnType<typeof prepareHumanFrameLerp> =
      prepareHumanFrameLerp(frame, start.point, end.point);
    const bends: ReturnType<typeof prepareHumanFrameLerp> =
      prepareHumanFrameLerp(frame, start.bend, end.bend);
    const rotations: (u: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(start.rotation, end.rotation);
    return (root: IAutoMovieVector3) => {
      const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        root,
        hipOffset,
      );
      return (
        ratio: number,
        arch: number,
        passed: IAutoMovieVector3,
      ): IAutoMovieHumanLimbGoal => {
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          points(ratio, root, arch),
          AutoMovieEngineVector3.scale(passed, way),
        );
        const asked: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          turn,
          rotations(ratio),
        );
        const ranged: IAutoMovieQuaternion = ankleRange(hip, point, asked);
        return {
          point,
          rotation:
            ranged === asked
              ? asked
              : HumanFootRotation(
                  humanFootHeading(asked),
                  humanFootPitch(ranged),
                  humanFootRoll(asked),
                ),
          bend: bends(ratio, root),
        };
      };
    };
  }
  const leftLeg: ReturnType<typeof prepareLeg> = prepareLeg(
    fixed.start.legs.left,
    fixed.end.legs.left,
    hipOffsets.left,
    -1,
  );
  const rightLeg: ReturnType<typeof prepareLeg> = prepareLeg(
    fixed.start.legs.right,
    fixed.end.legs.right,
    hipOffsets.right,
    1,
  );
  // The two feet pass each other along the heading where their forward
  // gap, linear in the ratio, changes sign, s* = g0 / (g0 − g1); a lateral
  // gap there under two shank radii (the passing clearance a line walk
  // keeps) is opened half by each foot, outward, by a bump that is the
  // shortfall at s* and zero at both ends, s(1 − s) / (s*(1 − s*)).
  const along: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: heading,
  })({ x: 0, y: 0, z: 1 });
  const rightward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(along, { x: 0, y: 1, z: 0 }),
  );
  const apart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    fixed.start.legs.right.point,
    fixed.start.legs.left.point,
  );
  const apartEnd: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    fixed.end.legs.right.point,
    fixed.end.legs.left.point,
  );
  const g0: number = AutoMovieEngineVector3.dot(apart, along);
  const g1: number = AutoMovieEngineVector3.dot(apartEnd, along);
  // A pass is a sign change of two real gaps, strictly inside the
  // flight: feet landing side by side leave a floating-point zero gap,
  // whose pass at the very end made the bump 0/0. A pair whose feet change
  // sides across the line as well (a crossing landing) is the law's own
  // crossing, not a pass to open.
  const passAt: number | undefined =
    g0 * g1 < 0 && Math.min(Math.abs(g0), Math.abs(g1)) > PASS_GAP
      ? g0 / (g0 - g1)
      : undefined;
  const passBump: number =
    passAt === undefined ||
    AutoMovieEngineVector3.dot(apart, rightward) <= 0 ||
    AutoMovieEngineVector3.dot(apartEnd, rightward) <= 0
      ? 0
      : Math.max(
          0,
          2 * body.measure.shankRadius -
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.prepareLerp(apart, apartEnd)(passAt),
              rightward,
            ),
        );
  const half: number = passBump / 2;
  const passSpan: number =
    passAt === undefined || passBump === 0 ? 1 : passAt * (1 - passAt);
  const passing: (ratio: number) => IAutoMovieVector3 =
    passAt === undefined || passBump === 0
      ? (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 })
      : (ratio: number): IAutoMovieVector3 =>
          AutoMovieEngineVector3.scale(
            rightward,
            half * Math.min(1, (ratio * (1 - ratio)) / passSpan),
          );
  const minimumJerk: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (root: IAutoMovieVector3) => {
    const left: ReturnType<typeof leftLeg> = leftLeg(root);
    const right: ReturnType<typeof rightLeg> = rightLeg(root);
    return (ratio: number): IAutoMovieMotionHumanPosture => {
      const eased: number = minimumJerk.share(ratio);
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...fixed.start.joints,
      };
      for (const track of tracks)
        joints[track.bone] = [
          track.from[0] + track.delta[0] * eased,
          track.from[1] + track.delta[1] * eased,
          track.from[2] + track.delta[2] * eased,
        ];
      const arch: number = archHeight * Math.sin(Math.PI * ratio);
      const passed: IAutoMovieVector3 = passing(eased);
      return {
        root,
        yaw: heading,
        pitch: 0,
        roll: 0,
        joints,
        limbs: {
          leftLeg: left(eased, arch, passed),
          rightLeg: right(eased, arch, passed),
        },
      };
    };
  };
}

/*
 * Identify the actual flight request whose ground phase owns a turned
 * landing.
 * Parameter flight: The plan's original flight request.
 * Returns: Whether its ground phase already adopts the terminal yaw.
 */
export function jumpAirborneHasTurnedLanding(
  flight: IAutoMovieMotionHumanFlight,
): boolean {
  return flight.touchdown?.turnedLanding === true;
}

/*
 * The geometry requirement belonging to a native planted touchdown.
 * Parameter flight: The original placed flight request.
 * Returns: The angular target and the exact read-back check for this request,
 * if present.
 */
export function jumpAirborneTouchdown(
  flight: IAutoMovieMotionHumanFlight,
): IAutoMovieMotionHumanFlight.ITouchdown | undefined {
  return flight.touchdown;
}
