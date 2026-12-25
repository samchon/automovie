import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagingOpponentLimit,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeFrame } from "../frame-reading/placeFrame";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IProvenMiss } from "./IProvenMiss";
import { hangFrame } from "./hangFrame";

const PLACES: readonly string[] = ["x", "y", "z"];

/**
 * Prove that two frames can come neither as near nor as far as a wish asks.
 *
 * Each frame hangs within two distances of a point that no unknown moves. So the distance of
 * both has a least and a greatest value, and what is asked is compared with them. A region of
 * places counts from where the second frame hangs when the first one stands still, and else
 * from the first one.
 *
 * @param places The rows of the wanted place in the axes of the first frame, or the wanted
 *   distance.
 * @returns `null` where nothing is proven.
 */
export function proveSpan(
  problem: IPoseProblem,
  scene: IMeasuringScene,
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
  places: readonly IPoseRow[] | Pick<IAskedRange, "least" | "most">,
  tolerance: number,
): IAutoMovieStagingResult<Omit<IProvenMiss, "statement" | "parts"> | null> {
  const first = hangFrame(problem, scene, a, b);
  if (!first.success) return first;
  const second = hangFrame(problem, scene, b, a);
  if (!second.success) return second;
  if (first.value === null || second.value === null)
    return { success: true, value: null };
  const [one, other] = [first.value, second.value];
  const { distance, subtract, component } = AutoMovieGeometryVector3;
  const apart: number = distance(one.anchor, other.anchor);
  let least: number = Math.max(
    0,
    apart - one.most - other.most,
    one.least - apart - other.most,
    other.least - apart - one.most,
  );
  let most: number = apart + one.most + other.most;
  let from: number;
  let to: number;
  if ("least" in places) ({ least: from, most: to } = places);
  else {
    let point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    if (one.limit === null) {
      const at = placeFrame(scene.placing, a);
      if (!at.success) return at;
      const { position, rotation } = at.value.at;
      point =
        AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), subtract(other.anchor, position));
      [least, most] = [other.least, other.most];
    }
    let [nearest, farthest]: [number, number] = [0, 0];
    PLACES.forEach((name: string, axis: number): void => {
      const row: IPoseRow | undefined = places.find(({ part }) => part === name);
      const origin: number = component(point, axis);
      const [low, high] = row === undefined
        ? [-Infinity, Infinity]
        : [
            row.value + row.lower * row.tolerance - origin,
            row.value + row.upper * row.tolerance - origin,
          ];
      const near: number = Math.max(low, -high, 0);
      const far: number = Math.max(Math.abs(low), Math.abs(high));
      nearest += near * near;
      farthest += far * far;
    });
    [from, to] = [Math.sqrt(nearest), Math.sqrt(farthest)];
  }
  const lacks: number = Math.max(from - most, least - to);
  const against: readonly IAutoMovieStagingOpponentLimit[] = [one.limit, other.limit].flatMap(
    (limit) => (limit === null ? [] : [limit]),
  );
  if (lacks <= tolerance || against.length === 0)
    return { success: true, value: null };
  return {
    success: true,
    value: {
      remains: { value: lacks, unit: "m" },
      against,
      reason: from - most >= least - to
        ? "The wanted place is farther than all joints together can reach."
        : "The wanted place is nearer than the joints can fold.",
    },
  };
}
