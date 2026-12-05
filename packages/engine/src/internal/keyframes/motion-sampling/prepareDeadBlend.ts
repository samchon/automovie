import { IAutoMoviePose } from "@automovie/interface";
import { AutoMovieEngineBoneNames } from "../../../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type {
  AutoMovieEngineMotionSampling,
} from "../../../motion/AutoMovieEngineMotionSampling";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { Angles } from "./Angles";
import { IDENTITY_TRANSFORM } from "./IDENTITY_TRANSFORM";
import type { IPosed } from "./IPosed";
import { NEUTRAL } from "./NEUTRAL";
import { deadFade } from "./deadFade";
import { deadPosition } from "./deadPosition";
import { posed } from "./posed";
import { prepareDeadRotation } from "./prepareDeadRotation";
import { prepareDeadSeconds } from "./prepareDeadSeconds";

/**
 * Smooths a cut into a motion whose rate at the cut is unknown.
 *
 * The outgoing pose runs on at a decaying rate while the incoming one fades
 * in, so pose and rate are continuous at the cut. Use it for an interruption.
 * Where the incoming rate is known use `prepareInertializePose`. Apply plants and
 * grips after it. No refusal.
 *
 * Skill and seed change nothing here.
 *
 * Follows Holden 2023, "Dead Blending".
 *
 * @param props The outgoing state, the fade and the halflife.
 * @returns The pose for the seconds since the cut and the incoming pose then.
 */
export function prepareDeadBlend(
  props: AutoMovieEngineMotionSampling.IDeadBlend,
): (t: number, pose: IAutoMoviePose) => IAutoMoviePose {
  const { source, duration } = props;
  const cut: IPosed = posed(source.pose);
  const codec = AutoMovieEngineKinematics.preparePoseJointCodec(props.rig);
  const extrapolate = prepareDeadSeconds(props.halflife);
  const root = source.pose.root ?? IDENTITY_TRANSFORM;
  const rootRotation = prepareDeadRotation(
    root.rotation,
    source.velocity.angular,
  );
  const active: number[] = [];
  const readers = AutoMovieEngineBoneNames.map((_, index: number) => {
    const from: Angles = cut.angles[index] ?? NEUTRAL;
    const rate: Angles = source.velocity.joints[index] ?? NEUTRAL;
    const spin = source.velocity.spins[index] ?? ZERO;
    if (
      cut.angles[index] !== undefined ||
      rate.some((r) => r !== 0) ||
      spin.x !== 0 ||
      spin.y !== 0 ||
      spin.z !== 0
    )
      active.push(index);
    if (codec.ball(index)) {
      const rotate = prepareDeadRotation(codec.rotation(index, from), spin);
      return (to: Angles, seconds: number, fade: number): Angles =>
        codec.angles(index, rotate(seconds, codec.rotation(index, to), fade));
    }
    return (to: Angles, seconds: number, fade: number): Angles => {
      const result: Angles = [0, 0, 0];
      for (let i = 0; i < 3; ++i) {
        const outgoing = from[i]! + rate[i]! * seconds;
        result[i] =
          outgoing +
          fade * AutoMovieEngineMath.shortestDegrees(to[i]! - outgoing);
      }
      return result;
    };
  });
  return (t, pose) => {
    if (t <= 0) return source.pose;
    if (t >= duration) return pose;
    const seconds = extrapolate(t);
    const fade = deadFade(t / duration);
    const incoming = posed(pose);
    const indices = incoming.order.concat(
      active.filter((i) => incoming.angles[i] === undefined),
    );
    const target = pose.root ?? IDENTITY_TRANSFORM;
    return {
      skeleton: pose.skeleton,
      joints: indices.map((index) => {
        const [flexion, abduction, twist] = readers[index]!(
          incoming.angles[index] ?? NEUTRAL,
          seconds,
          fade,
        );
        return {
          bone: AutoMovieEngineBoneNames[index]!,
          flexion,
          abduction,
          twist,
        };
      }),
      root: {
        translation: deadPosition(
          root.translation,
          source.velocity.linear,
          seconds,
          target.translation,
          fade,
        ),
        rotation: rootRotation(seconds, target.rotation, fade),
        scale: AutoMovieEngineVector3.prepareLerp(
          root.scale,
          target.scale,
        )(fade),
      },
      ...(source.pose.compression !== undefined ||
      pose.compression !== undefined
        ? {
            compression:
              (1 - fade) * (source.pose.compression ?? 0) +
              fade * (pose.compression ?? 0),
          }
        : {}),
    };
  };
}
