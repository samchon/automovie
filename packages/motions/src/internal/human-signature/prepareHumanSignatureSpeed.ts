import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanSignature,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanSignatureJoint } from "./prepareHumanSignatureJoint";
import { prepareHumanSignatureTimes } from "./prepareHumanSignatureTimes";

/**
 * The peak speed of a joint centre over a window, metres per second, by
 * central differences at 240 Hz: at each instant of the 240 Hz series from
 * the window's start (`times`), the displacement between the series' own
 * neighbours over the time between them. Neighbouring differences share their
 * instants, so each instant of the series, and one past either end, is read
 * once; an instant less and plus a 240th would lie beside the series by
 * binary rounding and be read apart.
 *
 * @param reader The performer.
 * @param bone The bone whose joint it is.
 * @returns The reader of the peak speed over a window, from its start to its
 *   end, seconds.
 */
export function prepareHumanSignatureSpeed(
  reader: IAutoMovieMotionHumanSignature.IBones,
  bone: AutoMovieHumanoidBone,
): (start: number, end: number) => number {
  const rate: number = 240;
  const { motion }: IAutoMovieMotionHumanSignature.IBones = reader;
  const joint: (t: number) => IAutoMovieVector3 = prepareHumanSignatureJoint(reader, bone);
  return (start: number, end: number): number => {
    const first: number = Math.max(1 / rate, start);
    const count: number = prepareHumanSignatureTimes(
      first,
      Math.min(end, motion.end - 1 / rate),
      rate,
    ).length;
    if (count === 0) return 0;

    // The series' instant k, from -1 to count, inside the motion, each read
    // once: the difference at k spans k - 1 to k + 1.
    const instants: number[] = [];
    for (let k: number = -1; k <= count; k++)
      instants.push(
        Math.min(motion.end, Math.max(0, first + k / rate)),
      );
    const points: IAutoMovieVector3[] = instants.map(
      (t: number): IAutoMovieVector3 => joint(t),
    );
    let peak: number = 0;
    for (let k: number = 0; k < count; k++) {
      const a: IAutoMovieVector3 = points[k]!;
      const b: IAutoMovieVector3 = points[k + 2]!;
      peak = Math.max(
        peak,
        Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) /
          (instants[k + 2]! - instants[k]!),
      );
    }
    return peak;
  };
}
