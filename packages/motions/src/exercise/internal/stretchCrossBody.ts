import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlaced,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPlacedArm } from "../../compose/internal/humanPlacedArm";
import { prepareHumanPlacedWrist } from "../../compose/internal/prepareHumanPlacedWrist";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAlignHumanHandSurface,
} from "../../posture/internal/prepareAlignHumanHandSurface";
import { prepareHumanFrame } from "../../posture/internal/prepareHumanFrame";
import { prepareHumanHandSurface } from "../../posture/internal/prepareHumanHandSurface";

/*
 * The arms of the cross-body shoulder stretch (`stretch`): the stretched arm
 * crosses the chest until its wrist stands 1.2 shoulder half-widths across the
 * midline at shoulder height, a little ahead of the chest (provisional place),
 * so the hand as a whole is past the other shoulder, the palm facing back and
 * the fingers pointing across; the other palm presses the stretched arm a
 * little short of half way from that wrist to its shoulder, near its elbow.
 */
export namespace stretchCrossBody {
  /*
   * The two arms' primitives.
   * Parameter props: The body, the stretched side, the stretch's seconds, each
   * arm's resting angles, the weight over time and the entry heading.
   * Returns: The primitives.
   */
  export function arms(props: IArmsProps): IAutoMovieMotionHumanPrimitive[] {
    const { body, side, rest, weight, forward, yaw } = props;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
    const sign: number = side === "left" ? 1 : -1;
    const target: IAutoMovieVector3 = {
      x: -sign * 1.2 * m.shoulderHalfWidth,
      y: m.shoulderHeight,
      z: 0.35 * (m.upperArm + m.forearm),
    };
    const shoulderRest: IAutoMovieVector3 =
      body.rest[
        side === "left"
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!;
    const pressure: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      forward,
      m.forearmRadius + m.upperArmRadius,
    );
    const back: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
    const across: IAutoMovieVector3 = { x: -sign, y: 0, z: 0 };
    // Bind the target geometry once, as Godot's animation mixer binds its
    // track cache before playback. The sampled root still places both points.
    const fixed: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    });
    const facing: IAutoMovieVector3 = fixed.direction(back);
    const fingers: IAutoMovieVector3 = fixed.direction(across);
    const palm: ReturnType<ReturnType<typeof HumanHand.prepareOffset>> =
      HumanHand.prepareOffset(body, side, "palm", "flat")();
    const wrist: ReturnType<typeof prepareHumanHandSurface> =
      prepareHumanHandSurface(
        palm.point,
        prepareAlignHumanHandSurface(palm)({
          normal: facing,
          forward: fingers,
        }),
      );
    const wristOf: ReturnType<typeof prepareHumanPlacedWrist> =
      prepareHumanPlacedWrist(body, side);
    function frame(
      posture: IAutoMovieMotionHumanPosture,
    ): ReturnType<typeof prepareHumanFrame> {
      return Object.is(posture.yaw, yaw)
        ? fixed
        : prepareHumanFrame({ origin: posture.root, yaw: posture.yaw });
    }
    function reach(
      posture: IAutoMovieMotionHumanPosture,
      floor: ReturnType<typeof prepareHumanFrame>,
    ): IAutoMovieVector3 {
      return floor.point(target, {
        x: posture.root.x,
        y: 0,
        z: posture.root.z,
      });
    }
    return [
      ...humanPlacedArm({
        body,
        side,
        start: 0,
        end: props.duration,
        rest: rest(side),
        weight,
        // The wrist, not the palm, is carried past the other shoulder: the
        // palm lies a hand's own reach further across.
        place: (
          posture: IAutoMovieMotionHumanPosture,
        ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
          const floor: ReturnType<typeof prepareHumanFrame> = frame(posture);
          const at: Parameters<typeof wristOf>[0] = {
            point: reach(posture, floor),
            facing: floor === fixed ? { ...facing } : floor.direction(back),
            forward: floor === fixed ? { ...fingers } : floor.direction(across),
          };
          const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            at.point,
            floor === fixed
              ? wrist(at.point).point
              : wristOf(at),
          );
          return { ...at, point: AutoMovieEngineVector3.add(at.point, off) };
        },
        bend: "forward",
      }),
      ...humanPlacedArm({
        body,
        side: other,
        start: 0,
        end: props.duration,
        rest: rest(other),
        weight,
        place: (
          posture: IAutoMovieMotionHumanPosture,
        ): ReturnType<IAutoMovieMotionHumanPlaced.IArm["place"]> => {
          const floor: ReturnType<typeof prepareHumanFrame> = frame(posture);
          const shoulder: IAutoMovieVector3 = floor.point(
            shoulderRest,
            posture.root,
          );
          return {
            point: AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.prepareLerp(
                reach(posture, floor),
                shoulder,
              )(0.45),
              pressure,
            ),
            facing: floor === fixed ? { ...facing } : floor.direction(back),
          };
        },
        bend: "folded",
      }),
    ];
  }
}

/*
 * The record of `IArmsProps`'s site.
 */
type IArmsProps = {
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  duration: number;
  rest: (side: AutoMovieHumanSide) => IAutoMovieMotionHumanArmAngles.IAngles;
  weight: (t: number) => number;
  forward: IAutoMovieVector3;
  yaw: number;
};
