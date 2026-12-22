import { AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanHairHelix } from "./IHumanHairHelix";
import { countHumanHairSteps } from "./countHumanHairSteps";

/**
 * Sample a combed axis at the steps that its curl needs.
 *
 * The comb clears the head at every step, so combing at the chords of a tight
 * curl costs many times the comb of straight hair. The axis bends no faster
 * under a curl, so it is combed at the straight step and read here from the
 * centripetal Catmull-Rom curve through its points. The curve can pass inside
 * the clearance of the comb. `curlHumanHair` clears every wound point again.
 *
 * @param points Combed axis, three numbers per point, metres.
 * @param helix Curl to wind about the axis.
 * @returns Points at equal arc from root to tip, three numbers each.
 */
export function sampleHumanHairAxis(
  points: readonly number[],
  helix: IHumanHairHelix,
): number[] {
  const knots: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < points.length; i += 3)
    knots.push({ x: points[i]!, y: points[i + 1]!, z: points[i + 2]! });
  // The frame of the path needs a guide off its first tangent.
  const rise: number = Math.abs(points[4]! - points[1]!);
  const level: number = Math.hypot(points[3]! - points[0]!, points[5]! - points[2]!);
  const path: ReturnType<typeof AutoMovieGeometrySpatialPath.prepare> =
    AutoMovieGeometrySpatialPath.prepare({
      points: knots,
      up: rise > level ? { x: 1, y: 0, z: 0.5 } : { x: 0, y: 1, z: 0 },
    });
  if (path === null)
    throw new Error("A combed guide repeats a point or turns straight back.");
  const steps: number = countHumanHairSteps(helix, path.length, knots.length - 1);
  const sampled: number[] = points.slice(0, 3);
  for (let k: number = 1; k < steps; ++k) {
    const { position }: ReturnType<typeof path.at> = path.at(path.length * k / steps);
    sampled.push(position.x, position.y, position.z);
  }
  sampled.push(...points.slice(-3));
  return sampled;
}
