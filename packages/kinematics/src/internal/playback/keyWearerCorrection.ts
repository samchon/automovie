import {
  AutoMovieGeometryMotionKeys as Keys,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/**
 * Solve what a pose adds to a skin only where a straight way between two poses would miss it.
 *
 * The bones carry a skin far, and its correction only shifts it a little on them. One
 * correction takes tens of milliseconds, and a cloth asks for a skin at every step.
 *
 * @param frames World frames of the bones at each step.
 * @param solve `XYZ` offsets of the skin's vertices for one set of frames.
 * @param tolerance Metres by which an offset may miss.
 * @returns Reader of the offsets at a step, the same to the bit while the pose stays the
 * same. Its buffer is valid until the next one.
 */
export function keyWearerCorrection(
  frames: readonly (readonly Frame[])[],
  solve: (frames: readonly Frame[]) => Float64Array,
  tolerance: number,
): (step: number) => Float64Array {
  const read = (step: number): readonly Frame[] => {
    const low: number = Math.floor(step);
    const from: readonly Frame[] = frames[low]!;
    if (step === low) return from;
    return from.map((frame, i): Frame => {
      const to: Frame = frames[low + 1]![i]!;
      return {
        position: V.prepareLerp(frame.position, to.position)(step - low),
        rotation: Q.prepareSlerp(frame.rotation, to.rotation)(step - low),
      };
    });
  };
  const poses: Float64Array[] = frames.map((row) =>
    Float64Array.from(
      row.flatMap(({ position: p, rotation: q }) => [
        p.x,
        p.y,
        p.z,
        q.x,
        q.y,
        q.z,
        q.w,
      ]),
    ),
  );
  const keys = Keys.select(poses, (step) => solve(read(step)), miss, tolerance);
  /** The step from which each step's pose has stood. Cloth sleeps only on a skin that does not move at all. */
  const since: number[] = [0];
  for (let step: number = 1; step < poses.length; ++step)
    since.push(poses[step]!.every((x, k) => x === poses[step - 1]![k]) ? since[step - 1]! : step);
  const mixed: Float64Array = new Float64Array(keys[0]!.value.length);
  return (at) => {
    const step: number = since[at]!;
    const next: number = keys.findIndex(({ pose }) => pose >= step);
    const to = keys[next]!;
    if (to.pose === step) return to.value;
    const from = keys[next - 1]!;
    const share: number = (step - from.pose) / (to.pose - from.pose);
    for (let k: number = 0; k < mixed.length; ++k)
      mixed[k] = from.value[k]! + share * (to.value[k]! - from.value[k]!);
    return mixed;
  };
}

/** The farthest that a vertex lies from its way between two keys. */
function miss(
  from: Float64Array,
  to: Float64Array,
  share: number,
  solved: Float64Array,
): number {
  let most: number = 0;
  for (let k: number = 0; k < solved.length; k += 3) {
    const x: number = from[k]! + share * (to[k]! - from[k]!) - solved[k]!;
    const y: number = from[k +
      1]! + share * (to[k +
      1]! -
      from[k +
      1]!) -
      solved[k +
      1]!;
    const z: number = from[k +
      2]! + share * (to[k +
      2]! -
      from[k +
      2]!) -
      solved[k +
      2]!;
    most = Math.max(most, x * x + y * y + z * z);
  }
  return Math.sqrt(most);
}
