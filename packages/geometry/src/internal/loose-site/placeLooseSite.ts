import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { nearestRotation } from "../rotation/nearestRotation";
import { rotateVector } from "../rotation/quaternion";
import type { ILooseSite } from "./ILooseSite";
import type { ILooseSitePlace } from "./ILooseSitePlace";
import { turnLooseCord } from "./turnLooseCord";
import { turningSpeedOfFit } from "./turningSpeedOfFit";

/**
 * Tell where a site on loose matter is and how it moves. Its place is the weighted mean of
 * the points that carry it.
 *
 * At rest the site has the attitude that the rig states in the axes of the part. In a sheet
 * and in a volume it turns by the rotation nearest to how the points around it have moved since. The
 * points of a cord say nothing of its twist, so there it turns by the least turn from the direction
 * of the cord at rest, carried by the root of the body, to its direction now.
 *
 * @param places World places of the points of the site, x, y, z of each, in their order.
 * @param speeds Their velocities, metres per second.
 * @param root Attitude and turning speed of the root link of the body, in which the part was
 *   stated at rest.
 * @returns `null` where no single attitude is nearest.
 * @reference M. Müller, B. Heidelberger, M. Teschner, M. Gross, "Meshless deformations based
 *   on shape matching", ACM TOG 24(3), 2005: the attitude of a group of points as the
 *   rotation nearest to the sum of the products of their places now and at rest.
 */
export function placeLooseSite(
  site: ILooseSite,
  places: Float64Array,
  speeds: Float64Array,
  root: { readonly rotation: IAutoMovieQuaternion; readonly angular: IAutoMovieVector3 },
): ILooseSitePlace | null {
  const position: IAutoMovieVector3 = sumPoints(places, site.weights);
  const linear: IAutoMovieVector3 = sumPoints(speeds, site.weights);
  if (site.tangent) {
    const turned = turnLooseCord(
      rotateVector(root.rotation, sumPoints(site.rest, site.tangent)),
      sumPoints(places, site.tangent),
      sumPoints(speeds, site.tangent),
      AutoMovieGeometryVector3.scale(
        root.angular,
        AutoMovieGeometryQuaternion.DEG2RAD,
      ),
    );
    if (!turned) return null;
    return {
      at: {
        position,
        rotation: turnedBy(
          AutoMovieGeometryQuaternion.multiply(turned.turn, root.rotation),
        ),
      },
      velocity: {
        linear,
        angular: AutoMovieGeometryVector3.scale(
          turned.spin,
          1 / AutoMovieGeometryQuaternion.DEG2RAD,
        ),
      },
    };
  }
  const now: Float64Array = lessMean(places);
  const rest: Float64Array = lessMean(site.rest);
  const moved: Float64Array = products(now, rest);
  const size: number = moved.reduce(
    (most, one) => Math.max(most, Math.abs(one)),
    0,
  );
  if (size === 0) return null;
  const scaled: Float64Array = moved.map((one) => one / size);
  const rotation: IAutoMovieQuaternion | null = nearestRotation(scaled, APART);
  if (!rotation) return null;
  const spin: IAutoMovieVector3 = turningSpeedOfFit(
    rotation,
    scaled,
    products(lessMean(speeds), rest).map((one) => one / size),
  );
  return {
    at: { position, rotation: turnedBy(rotation) },
    velocity: {
      linear,
      angular: AutoMovieGeometryVector3.scale(
        spin,
        1 / AutoMovieGeometryQuaternion.DEG2RAD,
      ),
    },
  };

  /** The attitude of the site after its matter turned. */
  function turnedBy(turn: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(turn, site.rotation),
    );
  }
}

/** Below this share of the greatest singular value two turns of the matter are as near as each other. */
const APART: number = 1e-9;

function sumPoints(
  points: Float64Array,
  weights: Float64Array,
): IAutoMovieVector3 {
  const sum: [number, number, number] = [0, 0, 0];
  for (const [point, weight] of weights.entries())
    for (
    const axis of
    [0, 1, 2] as const
  )
    sum[axis] +=
    weight * points[3 * point +
    axis]!;
  return { x: sum[0], y: sum[1], z: sum[2] };
}

function lessMean(points: Float64Array): Float64Array {
  const count: number = points.length / 3;
  const { x, y, z } = sumPoints(
    points,
    new Float64Array(count).fill(1 / count),
  );
  const mean: readonly number[] = [x, y, z];
  return points.map((one, at) => one - mean[at % 3]!);
}

/** The sum over all points of the products of their numbers in both lists, by rows. */
function products(left: Float64Array, right: Float64Array): Float64Array {
  const sums: Float64Array = new Float64Array(9);
  for (let first: number = 0; first < left.length; first += 3)
    for (let row: number = 0; row < 3; ++row)
      for (let column: number = 0; column < 3; ++column)
        sums[3 * row +
        column] = sums[3 * row +
        column]! + left[first +
        row]! * right[first +
        column]!;
  return sums;
}
