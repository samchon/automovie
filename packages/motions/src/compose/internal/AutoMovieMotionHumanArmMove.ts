import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanArmTarget, IAutoMovieMotionHumanEvaluation, IAutoMovieMotionHumanHand, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPrimitive, IAutoMovieVector3 } from "@automovie/interface";

import { HumanFrame } from "../../posture/internal/HumanFrame";
import { AutoMovieMotionHumanArmTarget } from "./AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanHand } from "./AutoMovieMotionHumanHand";

/*
 * An arm moved between an origin and a target by a weight, and the three
 * windows of it a phrase is made of: the reach, the hold and the retract.
 *
 * The members are `AutoMovieMotionHumanArm`'s, which names them.
 */
export namespace AutoMovieMotionHumanArmMove {
  /*
   * An arm moved between an origin and a target by a weight.
   * Parameter props: The movement.
   * Returns: The primitive, on the arm's and the hand's channels.
   */
  export function move(props: Move): IAutoMovieMotionHumanPrimitive {
    const limb: MoveLimb = `${props.side}Arm`;
    const fingers: (shape: IAutoMovieMotionHumanHand.Shape) => FingerWriter =
      prepareMoveFingers(props.side, props.fixedShape);
    function write(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      _before?: IAutoMovieMotionHumanPrimitive.Reader,
      resolution?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[2],
      projection?: Parameters<IAutoMovieMotionHumanArmTarget.Frame>[3],
      evaluation?: IAutoMovieMotionHumanEvaluation,
    ): IAutoMovieMotionHumanPosture {
      const target: IAutoMovieMotionHumanArmTarget.ITarget = props.target(
        posture,
        seconds,
        resolution,
        projection,
        evaluation,
      );
      const s: number = Math.min(1, Math.max(0, props.weight(seconds)));
      const placed: IAutoMovieMotionHumanArmTarget.ITarget =
        s >= 1
          ? target
          : {
              ...target,
              point: bowed(
                posture,
                props.side,
                AutoMovieMotionHumanArmTarget.point(posture, props.origin),
                target.point,
                s,
                props.curvature ?? 0,
              ),
              rotation: AutoMovieEngineQuaternion.slerp(
                AutoMovieEngineQuaternion.multiply(
                  HumanFrame.turn(posture.yaw),
                  props.origin.rotation,
                ),
                target.rotation,
                s,
              ),
            };
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      fingers(target.shape)(
        joints,
        target.curl ?? 0,
        props.shaped === undefined
          ? s
          : Math.min(1, Math.max(0, props.shaped(seconds))),
      );
      return {
        ...posture,
        joints,
        limbs: {
          ...posture.limbs,
          [limb]: AutoMovieMotionHumanArmTarget.goal(
            props.body,
            props.side,
            placed,
          ),
        },
      };
    }
    return {
      channels: [limb, `${props.side}Hand`],
      from: props.from,
      to: props.to,
      write,
    };
  }

  /*
   * A point of a path from one point to another that bows out to the arm's own
   * side: the straight path's point plus a sideways deviation that is greatest
   * at the middle and none at both ends (EMOTE's indirect Space). The side is
   * the performer's left for the left arm and right for the right, less its
   * part along the path; a path that runs sideways bows up.
   */
  function bowed(
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw">,
    side: AutoMovieHumanSide,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    share: number,
    curvature: number,
  ): IAutoMovieVector3 {
    const straight: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      from,
      to,
      share,
    );
    const path: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
    const length: number = AutoMovieEngineVector3.length(path);
    if (curvature === 0 || length < 1e-9) return straight;
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      path,
      1 / length,
    );
    function across(axis: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        axis,
        AutoMovieEngineVector3.scale(
          along,
          AutoMovieEngineVector3.dot(axis, along),
        ),
      );
    }
    const outward: IAutoMovieVector3 = across(
      HumanFrame.point(
        { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
        { x: side === "left" ? 1 : -1, y: 0, z: 0 },
      ),
    );
    const direction: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(outward) > 0.1
        ? outward
        : across({ x: 0, y: 1, z: 0 });
    return AutoMovieEngineVector3.add(
      straight,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(direction),
        curvature * length * Math.sin(Math.PI * share),
      ),
    );
  }
}

/*
 * The original finger interpolation in an owned joint record.
 */
type FingerWriter = ReturnType<
  typeof AutoMovieMotionHumanHand.prepareFingerWriter
>;

/*
 * A move may name a form known to the law during preparation.
 */
type Move = IAutoMovieMotionHumanArmTarget.IMove & {
  /*
   * The expected fixed form, when the target owns one.
   */
  fixedShape?: IAutoMovieMotionHumanHand.Shape;

  /*
   * The fingers' own weight, from the relaxed cascade to the target's shape,
   * when the hand is shaped on another clock than it is carried: a catch's
   * hand is formed by its `prepare` instant, before the arm reaches the ball
   * (Lacquaniti and Maioli 1989). The move's `weight` when absent.
   */
  shaped?: (seconds: number) => number;
};

/*
 * The alternatives of `MoveLimb`'s site.
 */
type MoveLimb = "leftArm" | "rightArm";

/*
 * Prepare the law's one fixed form or the named forms of a varying target.
 */
function prepareMoveFingers(
  side: AutoMovieHumanSide,
  fixed: IAutoMovieMotionHumanHand.Shape | undefined,
): (shape: IAutoMovieMotionHumanHand.Shape) => FingerWriter {
  const prepare: typeof AutoMovieMotionHumanHand.prepareFingerWriter =
    AutoMovieMotionHumanHand.prepareFingerWriter;
  if (fixed !== undefined) {
    const writer: FingerWriter = prepare(side, fixed);
    return (shape: IAutoMovieMotionHumanHand.Shape): FingerWriter =>
      shape === fixed ? writer : prepare(side, shape);
  }
  const writers: Record<IAutoMovieMotionHumanHand.Shape, FingerWriter> = {
    relaxed: prepare(side, "relaxed"),
    flat: prepare(side, "flat"),
    point: prepare(side, "point"),
    fist: prepare(side, "fist"),
    bridge: prepare(side, "bridge"),
  };
  return (shape: IAutoMovieMotionHumanHand.Shape): FingerWriter =>
    writers[shape];
}
