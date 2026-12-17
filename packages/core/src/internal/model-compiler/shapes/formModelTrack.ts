import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShapeTrack,
  IAutoMovieProfilePoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMotionPath } from "../../../motion/trajectory/AutoMovieCoreMotionPath";
import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import { meshOf } from "../../mesh-building/meshOf";
import { triangulateRegion } from "../../planar-region/triangulateRegion";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { quaternionFromBasis } from "../../rotation/rotationOperations/quaternionFromBasis";
import { add } from "../../vectors/vector3/add";
import type { IModelForm } from "../IModelForm";
import { stateModelStation } from "../stateModelStation";

/**
 * A section carried along a path: its sides between neighbouring stations, and
 * two flat ends unless the path closes.
 *
 * Follows the path mode of `CSGPolygon3D::_build_brush` of Godot `7c97c29779`
 * (`modules/csg/csg_shape.cpp`), which stands a triangulated polygon on the
 * rotation sampled along the curve. The stations divide each span between two
 * points and stand on every point, as `calculate_evaluated_num` of Blender
 * `93044e114a` (`source/blender/blenkernel/intern/curve_catmull_rom.cc`) counts
 * them.
 *
 * @throws {Error} If the path or the section is invalid, or a span has no
 *   segment.
 */
export function formModelTrack(
  shape: IAutoMovieModelShapeTrack,
): IModelForm & Required<Pick<IModelForm, "station">> {
  const { section, segments } = shape;
  if (!Number.isInteger(segments) || segments < 1)
    throw new Error(`its ${segments} segments are no positive whole number`);
  const prepared = AutoMovieCoreMotionPath.prepare(shape.path);
  if (!prepared.success)
    throw new Error(
      `its path is refused: ${prepared.errors.map(({ reason }): string => reason).join(" ")}`,
    );
  const region = triangulateRegion(section, [], "section");
  if (!region.success) throw new Error(readGeometryFailureReason(region));
  const path: AutoMovieCoreMotionPath.IPointed = prepared.value;
  return {
    solids: [],
    drawn: {
      type: "mesh",
      mesh: sweep(
        divide(path, segments).map(path.at),
        region.value.points,
        region.value.triangles,
        path.closed,
      ),
    },
    surface: null,
    station: stateModelStation(
      "distance",
      (station): IAutoMovieRigidTransform => stationOf(path, station),
    ),
    nested: null,
  };
}

/** The distances of the stations; a closed path's first is not repeated. */
function divide(
  path: AutoMovieCoreMotionPath.IPointed,
  segments: number,
): number[] {
  const { points, closed, length } = path;
  const ends: readonly number[] = closed ? [...points, length] : points;
  const stations: number[] = ends
    .slice(1)
    .flatMap((to: number, i: number): number[] =>
      Array.from(
        { length: segments },
        (_: unknown, k: number): number =>
          ends[i]! + ((to - ends[i]!) * k) / segments,
      ),
    );
  return closed ? stations : [...stations, length];
}

/** The sides and the ends over sections that share their corners. */
function sweep(
  frames: readonly AutoMovieCoreMotionPath.ISample[],
  points: readonly IAutoMovieProfilePoint[],
  triangles: readonly number[],
  closed: boolean,
): ReturnType<typeof meshOf> {
  const count: number = points.length;
  const positions: number[] = frames.flatMap(
    ({ point, rotation }): number[] =>
      points.flatMap(({ x, y }: IAutoMovieProfilePoint): number[] => {
        const corner: IAutoMovieVector3 = add(
          point,
          rotateVector(rotation, { x, y, z: 0 }),
        );
        return [corner.x, corner.y, corner.z];
      }),
  );
  const indices: number[] = [];
  const spans: number = closed ? frames.length : frames.length - 1;
  for (let span: number = 0; span < spans; ++span) {
    const a: number = count * span;
    const b: number = count * ((span + 1) % frames.length);
    for (let k: number = 0; k < count; ++k) {
      const next: number = (k + 1) % count;
      indices.push(a + k, a + next, b + next, a + k, b + next, b + k);
    }
  }
  if (!closed) {
    const tip: number = count * (frames.length - 1);
    for (let i: number = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [triangles[i]!, triangles[i + 1]!, triangles[i + 2]!];
      indices.push(a, c, b, tip + a, tip + b, tip + c);
    }
  }
  return meshOf(positions, indices);
}

/**
 * The path's frame at a distance, turned so that `+X` runs along the path and
 * `+Y` along the section's first axis, as on every other spine.
 */
function stationOf(
  path: AutoMovieCoreMotionPath.IPointed,
  { distance }: IAutoMovieModelAnchor.ITravel,
): IAutoMovieRigidTransform {
  if (!(distance >= 0 && distance <= path.length))
    throw new Error(
      `a station at ${distance} m lies off the path, 0 to ${path.length} m`,
    );
  const { point, rotation } = path.at(distance);
  const axis = (x: number, y: number, z: number): IAutoMovieVector3 =>
    rotateVector(rotation, { x, y, z });
  const turned: IAutoMovieQuaternion = quaternionFromBasis(
    axis(0, 0, 1),
    axis(1, 0, 0),
    axis(0, 1, 0),
  );
  return { position: point, rotation: turned };
}
