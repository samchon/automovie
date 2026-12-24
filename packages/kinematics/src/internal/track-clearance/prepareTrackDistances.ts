import {
  AutoMovieGeometryPhysics as Physics,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShapeBounds as Bounds,
  IAutoMovieCompilerTrackClearance as Clearance,
  IAutoMovieMotionHumanColliders as Colliders,
  IAutoMovieRigidTransform as Pose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export function prepareTrackDistances(
  input: Clearance.IInput,
  rows: ReadonlyMap<string, number>,
): IReader[] {
  const obstacles = input.obstacles.flatMap(({ subject, shapes, pose }) =>
    shapes.map((shape) => ({
      subject,
      shape,
      pose,
      bounds: Physics.preparePhysicalShapeBounds(shape)(pose),
    })),
  );
  return input.segments.map((segment: Colliders.ISegment): IReader => {
    const bone: AutoMovieHumanoidBone = segment.bone as AutoMovieHumanoidBone;
    const local: Pose = { position: segment.offset, rotation: segment.rotation };
    let reach: number = 0;
    for (const shape of segment.shapes) {
      const { min, max } = Physics.preparePhysicalShapeBounds(shape)(local);
      reach = Math.max(reach, Math.hypot(
        Math.max(Math.abs(min.x), Math.abs(max.x)),
        Math.max(Math.abs(min.y), Math.abs(max.y)),
        Math.max(Math.abs(min.z), Math.abs(max.z)),
      ));
    }
    const pairs = obstacles.map(({ subject, shape, pose, bounds }) => ({
      subject, pose, bounds,
      queries: segment.shapes.map((part) => Physics.preparePhysicalShapePairDistance(part, shape)),
    }));
    return {
      row: rows.get(bone)!,
      reach,
      distance(joint, time, record): number {
        let placed: Pose | undefined;
        let minimum: number = Infinity;
        for (const pair of pairs) {
          // A disjoint bounding sphere gives a lower bound. Within one
          // segment radius of the surface retain a narrow-phase witness.
          const gap: number = boxGap(joint.position, pair.bounds) - reach;
          if (gap > reach) {
            minimum = Math.min(minimum, gap);
            continue;
          }
          placed ??= {
            position: V.add(joint.position, Q.rotateVector(joint.rotation, segment.offset)),
            rotation: Q.multiply(joint.rotation, segment.rotation),
          };
          let distance: number = Infinity;
          for (const read of pair.queries)
            distance = read(placed, pair.pose, distance);
          minimum = Math.min(minimum, distance);
          record({ time, bone, subject: pair.subject, distance });
        }
        return minimum;
      },
    };
  });
}

interface IReader {
  row: number;
  reach: number;
  distance(
    pose: Pose,
    time: number,
    record: (sample: Clearance.IWitness) => void,
  ): number;
}

function boxGap(point: Vector, { min, max }: Bounds.IResult): number {
  return Math.hypot(
    Math.max(min.x - point.x, 0, point.x - max.x),
    Math.max(min.y - point.y, 0, point.y - max.y),
    Math.max(min.z - point.z, 0, point.z - max.z),
  );
}
