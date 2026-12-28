import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { IProvenMiss } from "./IProvenMiss";
import { hangFrame } from "./hangFrame";

/**
 * Prove that two frames can come neither as near nor as far as a wish asks.
 *
 * Each frame hangs within two distances of a point that no unknown moves. So the distance of
 * both has a least and a greatest value, and what is asked is compared with them. A region of
 * places counts from where the second frame hangs when the first one stands still, and else
 * from the first one.
 *
 * @param places The bounds of the wanted place along the three axes of the first frame, or the
 *   wanted distance.
 * @returns `null` where nothing is proven.
 */
export function proveSpan(
  problem: IPoseProblem,
  scene: IMeasuringScene,
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
  places: readonly (readonly [low: number, high: number])[] | Pick<IAskedRange, "least" | "most">,
  tolerance: number,
): IAutoMovieStagingResult<Omit<IProvenMiss, "statement" | "rows"> | null> {
  const first = hangFrame(problem, scene, a, b);
  if (!first.success) return first;
  const second = hangFrame(problem, scene, b, a);
  if (!second.success) return second;
  if (first.value === null || second.value === null)
    return { success: true, value: null };
  const [one, other] = [first.value, second.value];
  const { distance, subtract, component, length } = AutoMovieGeometryVector3;
  const apart: number = distance(one.anchor, other.anchor);
  const fromOne: number = one.least - apart - other.most;
  const fromOther: number = other.least - apart - one.most;
  let least: number = Math.max(0, apart - one.most - other.most, fromOne, fromOther);
  // A gap between disjoint reaches uses both maxima. When one reach
  // surrounds the other, its minimum radius keeps the two apart.
  let inner = least === fromOne ? one : least === fromOther ? other : null;
  let most: number = apart + one.most + other.most;
  let from: number;
  let to: number;
  let toward: IAutoMovieVector3 | null = null;
  if ("least" in places) ({ least: from, most: to } = places);
  else {
    const { rotateVector, inverse } = AutoMovieGeometryQuaternion;
    let point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let turned: IAutoMovieQuaternion | null = null;
    if (one.limit === null) {
      const at = placeFrame(scene.placing, a);
      if (!at.success) return at;
      const { position, rotation } = at.value.at;
      turned = rotation;
      point = rotateVector(inverse(rotation), subtract(other.anchor, position));
      [least, most] = [other.least, other.most];
      inner = other;
    }
    let farthest: number = 0;
    const [x, y, z] = places.map((bounds, axis: number): number => {
      const [low, high] = bounds.map((bound: number): number => bound - component(point, axis)) as [number, number];
      const far: number = Math.max(Math.abs(low), Math.abs(high));
      farthest += far * far;
      return low > 0 ? low : Math.min(high, 0);
    });
    const nearest: IAutoMovieVector3 = { x: x!, y: y!, z: z! };
    [from, to] = [length(nearest), Math.sqrt(farthest)];
    if (turned !== null && from > 0) toward = rotateVector(turned, nearest);
  }
  const lacks: number = Math.max(from - most, least - to);
  if (lacks <= tolerance || (one.limit === null && other.limit === null))
    return { success: true, value: null };
  const nearer: boolean = least - to > from - most;
  const against: IAutoMovieStagingOpponentLimit[] = [];
  for (const frame of [one, other]) {
    if (frame.limit === null) continue;
    against.push(nearer && frame === inner
      ? { ...frame.limit, limit: { value: frame.least, unit: "m" } }
      : frame.limit);
  }
  return {
    success: true,
    value: {
      remains: { value: lacks, unit: "m" },
      ...(toward === null ? {} : { toward }),
      against,
      reason: nearer
        ? "The wanted place is nearer than the joints can fold."
        : "The wanted place is farther than all joints together can reach.",
    },
  };
}
