import {
  IAutoMoviePose,
  type AutoMovieMotionSampleSide,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseState,
  type IAutoMovieQuaternion,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { ZERO } from "../../vectors/vector3/ZERO";
import type { Angles } from "./Angles";
import type { IPosed } from "./IPosed";
import { NEUTRAL } from "./NEUTRAL";
import { posed } from "./posed";
import { samplePoseVelocityRotationVector } from "./samplePoseVelocityRotationVector";

/**
 * Prepare the reading of a current articulation/root's rotation vector from one
 * inverse origin.
 */
function prepareSpin(
  from: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    samplePoseVelocityRotationVector(
      AutoMovieEngineQuaternion.multiply(rotation, from),
    );
}

/**
 * Prepare a pose and its rate of change at one instant, read from the pure
 * function of time that produces it.
 *
 * Read from both sides, the rate is the symmetric difference `(f(t + h) - f(t -
 * h)) / 2h` of every clinical angle and of the root translation, and the root's
 * angular velocity is the rotation vector of `q(t + h) q(t - h)^-1` over `2h`.
 * A motion that only exists on one side of the instant (the action a cut ends,
 * the action a cut begins) is read from that side alone, by the three-point
 * difference `s (-3 f(t) + 4 f(t + s h) - f(t + 2 s h)) / 2h` with `s` the
 * side's sign, the rotation vectors taken from `q(t)`: a symmetric difference
 * would average the motion's rate with whatever its function returns across the
 * instant. Differencing the source function, never emitted frames, keeps the
 * estimate free of the frame grid: either difference is second order, its error
 * `O(h^2)` times the third derivative. An angle absent from a sample counts as
 * zero, its clinical neutral.
 *
 * Each joint's angular velocity (`spins`) is read the way the root's is, from
 * the rotation vectors of its articulation at the same samples
 * (AutoMovieEngineKinematics.preparePoseJointCodec), never from the angle
 * rates: at an angle chart's gimbal the angle rates of a smooth rotation are
 * unbounded, while its angular velocity is not.
 *
 * A pose whose limbs are fitted to targets carries each fit's resolution into
 * the difference, divided by `h`. With `continued`, the rate is read from the
 * instant's own fits continued to its neighbours (each seeded with the
 * instant's choice and refined to samplePoseVelocity.tolerance,
 * `IAutoMovieSwivelNear`), the instant's sample included, while the pose
 * returned is still `sample`'s: the difference then sees the motion, not the
 * fits' resolution, and a fit whose best basin changes inside the step is read
 * on the branch the instant is on.
 *
 * @param codec The codec of the rig the joints' angles are read through for
 *   `spins`.
 * @param step The difference interval `h`, seconds; 1 ms by default.
 * @param side Which side of the instant the motion is read from: both by
 *   default.
 * @returns The reader of the pose as a pure function of seconds, the instant,
 *   and the pose as a pure function of seconds with every fit continued from
 *   the instant's, the rate's samples, `sample` when omitted: the pose at the
 *   instant and its velocity.
 */
export function prepareSamplePoseVelocity(
  codec: IAutoMoviePoseJointCodec.ICodec,
  step: number = 1e-3,
  side: AutoMovieMotionSampleSide = "both",
): (
  sample: (t: number) => IAutoMoviePose,
  t: number,
  continued?: (t: number) => IAutoMoviePose,
) => IAutoMoviePoseState {
  if (step <= 0) throw new Error("A velocity step is positive");
  // The weights of the difference `(near * f(a) + far * f(b) + here * f(t)) /
  // 2h`.
  const both: boolean = side === "both";
  const sign: number = side === "before" ? -1 : 1;
  const near: number = both ? 1 : 4 * sign;
  const far: number = both ? -1 : -sign;
  const here: number = both ? 0 : -3 * sign;
  const span: number = 2 * step;
  function rate(x: number, y: number, z: number): number {
    return (near * x + far * y + here * z) / span;
  }
  return (
    sample: (t: number) => IAutoMoviePose,
    t: number,
    continued?: (t: number) => IAutoMoviePose,
  ): IAutoMoviePoseState => {
    const pose: IAutoMoviePose = sample(t);

    // The rate's samples: the instant and two beside it, continued from the
    // instant's fits when `continued` is given.
    const read: (t: number) => IAutoMoviePose = continued ?? sample;
    const instant: IAutoMoviePose =
      continued === undefined ? pose : continued(t);
    const a: IAutoMoviePose = read(t + sign * step);
    const b: IAutoMoviePose = read(both ? t - step : t + 2 * sign * step);
    const posedA: IPosed = posed(a);
    const posedB: IPosed = posed(b);
    const posedInstant: IPosed = posed(instant);
    const joints: ([number, number, number] | undefined)[] = [];
    // Joint spins: the rotation vectors of each articulation at the two
    // samples beside the instant, from the same origin sample as the root's
    // below.
    const spins: (IAutoMovieVector3 | undefined)[] = [];
    for (const index of [
      ...posedA.order,
      ...posedB.order,
      ...posedInstant.order,
    ]) {
      if (joints[index] !== undefined) continue;
      const x: Angles = posedA.angles[index] ?? NEUTRAL;
      const y: Angles = posedB.angles[index] ?? NEUTRAL;
      const z: Angles = posedInstant.angles[index] ?? NEUTRAL;
      joints[index] = [
        rate(x[0], y[0], z[0]),
        rate(x[1], y[1], z[1]),
        rate(x[2], y[2], z[2]),
      ];
      const origin: IAutoMovieQuaternion = codec.rotation(
        index,
        both ? y : z,
      );
      const spin: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 =
        prepareSpin(AutoMovieEngineQuaternion.inverse(origin));
      const sa: IAutoMovieVector3 = spin(codec.rotation(index, x));
      const sb: IAutoMovieVector3 = spin(
        both ? origin : codec.rotation(index, y),
      );
      spins[index] = {
        x: rate(sa.x, sb.x, 0),
        y: rate(sa.y, sb.y, 0),
        z: rate(sa.z, sb.z, 0),
      };
    }

    const ta: IAutoMovieVector3 = a.root?.translation ?? ZERO;
    const tb: IAutoMovieVector3 = b.root?.translation ?? ZERO;
    const ti: IAutoMovieVector3 = instant.root?.translation ?? ZERO;

    // Rotation vectors are taken from the far sample when reading both sides,
    // where the near one's is the whole turn, and from the instant otherwise.
    const origin: IAutoMovieQuaternion =
      (both ? b : instant).root?.rotation ??
      AutoMovieEngineQuaternion.identity();
    const spin: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 =
      prepareSpin(AutoMovieEngineQuaternion.inverse(origin));
    const ra: IAutoMovieVector3 = spin(
      a.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
    );
    const rb: IAutoMovieVector3 = spin(
      both
        ? origin
        : (b.root?.rotation ?? AutoMovieEngineQuaternion.identity()),
    );
    return {
      pose,
      velocity: {
        joints,
        spins,
        linear: {
          x: rate(ta.x, tb.x, ti.x),
          y: rate(ta.y, tb.y, ti.y),
          z: rate(ta.z, tb.z, ti.z),
        },
        angular: {
          x: rate(ra.x, rb.x, 0),
          y: rate(ra.y, rb.y, 0),
          z: rate(ra.z, rb.z, 0),
        },
      },
    };
  };
}
