import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieRigidTransform,
  IAutoMovieSweepFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { normalizeSurfaceFrame } from "../../surface-placement/normalizeSurfaceFrame";
import { cross } from "../../vectors/vector3/cross";
import { dot } from "../../vectors/vector3/dot";
import { mean } from "../../vectors/vector3/mean";
import { normalize } from "../../vectors/vector3/normalize";
import { prepareLerp } from "../../vectors/vector3/prepareLerp";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import { sampleModelSection } from "./sampleModelSection";

/**
 * The frame at a section of a solid loft, or at a share of the way from one to
 * the next.
 *
 * Without an angle it stands at the mean of the section's corners (`center` of
 * Parry `b3c3584`, `src/utils/center.rs`) with `+X` toward the next section's and
 * `+Y` along local X made square to it. With one it stands where that direction
 * meets a side, with `+X` along the side toward the next section and `+Y` out of
 * it.
 *
 * Every side is the straight surface between two neighbouring edges, whose point,
 * derivatives and normal are those of `HomotopySurface` of truck `f635820`
 * (`truck-geometry/src/decorators/homotopy.rs`).
 *
 * @param station The section's number from 0, with a fraction between two, and an
 *   angle in degrees from local `+X` toward `+Z`.
 * @throws {Error} If no section is there, or an angle is asked of sections that
 *   are not level. A wall has no station.
 */
export function stationModelLoft(
  shape: IAutoMovieModelShapeLoft,
  station: { readonly section: number; readonly angle?: number },
): IAutoMovieRigidTransform {
  const { section, angle } = station;
  const last: number = shape.outer.length - 1;
  if (!(last >= 1 && section >= 0 && section <= last))
    throw new Error(`a station at section ${section} lies off the loft, 0 to ${last}`);
  if (shape.inner !== undefined)
    throw new Error("a loft's wall has no station; only a solid loft has");
  const k: number = Math.min(Math.floor(section), last - 1);
  const low: IAutoMovieVector3[] = sampleModelSection(shape.outer[k]!);
  const high: IAutoMovieVector3[] = sampleModelSection(shape.outer[k + 1]!);
  if (low.length !== high.length)
    throw new Error("its sections differ in number or in points");
  const corners: IAutoMovieVector3[] = low.map(
    (point: IAutoMovieVector3, i: number): IAutoMovieVector3 =>
      prepareLerp(point, high[i]!)(section - k),
  );
  const centre: IAutoMovieVector3 = mean(corners);
  if (angle === undefined) {
    const frame: IAutoMovieSweepFrame = normalizeSurfaceFrame({
      origin: centre,
      normal: subtract(mean(high), mean(low)),
      forward: { x: 1, y: 0, z: 0 },
    });
    return {
      position: centre,
      rotation: quaternionFromBasis(frame.normal, frame.x, frame.y),
    };
  }
  if ([low, high].some((points) => points.some(({ y }) => y !== points[0]!.y)))
    throw new Error("a station's angle needs sections level in the part's Y");
  const x: number = Math.cos(angle * DEG2RAD);
  const z: number = Math.sin(angle * DEG2RAD);
  const side = (point: IAutoMovieVector3): number =>
    x * (point.z - centre.z) - z * (point.x - centre.x);
  for (let i: number = 0; i < corners.length; ++i) {
    const j: number = (i + 1) % corners.length;
    const a: number = side(corners[i]!);
    const b: number = side(corners[j]!);
    if (a === b || a * b > 0) continue;
    const t: number = a / (a - b);
    const position: IAutoMovieVector3 = prepareLerp(corners[i]!, corners[j]!)(t);
    const reach: IAutoMovieVector3 = subtract(position, centre);
    if (x * reach.x + z * reach.z <= 0) continue;
    const along: IAutoMovieVector3 = normalize(
      subtract(
        prepareLerp(high[i]!, high[j]!)(t),
        prepareLerp(low[i]!, low[j]!)(t),
      ),
    );
    const normal: IAutoMovieVector3 = normalize(
      cross(subtract(corners[j]!, corners[i]!), along),
    );
    // The corners may run either way round; out is away from the centre.
    const out: IAutoMovieVector3 = scale(normal, Math.sign(dot(normal, reach)));
    return {
      position,
      rotation: quaternionFromBasis(along, out, cross(along, out)),
    };
  }
  throw new Error(`a station's angle of ${angle} meets no side of its section`);
}
