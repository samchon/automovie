import { AutoMovieGeometryKinematicsOperations as Playback } from "@automovie/geometry";
import type {
  IAutoMovieCompilerTrackClearance as Clearance,
  IAutoMovieRigidTransform as Pose,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export function prepareTrackFigure(
  track: Clearance.ITrack,
  group: number,
  figure: Clearance.IFigure,
  width: number,
  offset: number,
): IFigureReader {
  const order = track.orders[group]!;
  const reflected: boolean = figure.reflected ?? true;
  const joints = new Map(figure.bones.map((joint) => [joint.bone, joint]));
  const specs: Playback.IPlaybackJointSpec[] = order.map((bone) => {
    const joint = joints.get(bone)!;
    const fallback = joint.constraint === undefined
      ? Playback.canonicalHumanoidPlaybackJoint(bone)
      : undefined;
    return {
      parent: joint.parent === null ? -1 : order.indexOf(joint.parent),
      axes: joint.axes ?? fallback?.axes,
      constraint: joint.constraint === undefined
        ? fallback?.constraint
        : joint.constraint,
      restRotation: joint.restRotation,
      plants: figure.plants?.filter((plant) => plant.bone === bone),
      reflected,
    };
  });
  const values = track.values.subarray(offset);
  const playback = Playback.prepareSkeletonTrackPlayback(
    specs,
    values,
    width,
    0,
    track.frames,
    7,
    1000,
    undefined,
    track,
  );
  function world(position: Vector, rotation: Rotation): Pose {
    // Reflection swaps X and Z and reverses the quaternion's axial vector.
    return reflected
      ? {
          position: { x: position.z, y: position.y, z: position.x },
          rotation: {
            x: -rotation.z,
            y: -rotation.y,
            z: -rotation.x,
            w: rotation.w,
          },
        }
      : { position, rotation };
  }
  function rotation(row: number): Rotation {
    const at: number = 4 * row;
    const q = playback.rotations;
    return { x: q[at]!, y: q[at + 1]!, z: q[at + 2]!, w: q[at + 3]! };
  }
  return {
    playback,
    read(row): Pose {
      const at: number = 3 * row;
      const p = playback.positions;
      return world({ x: p[at]!, y: p[at + 1]!, z: p[at + 2]! }, rotation(row));
    },
    key(frame, row): Pose {
      const at: number = frame * width + row * 7;
      const position: Vector = {
        x: values[at]! / 1000,
        y: values[at + 1]! / 1000,
        z: values[at + 2]! / 1000,
      };
      if (playback.snapped[row]) return world(position, rotation(row));
      const x: number = values[at + 3]!;
      const y: number = values[at + 4]!;
      const z: number = values[at + 5]!;
      const w: number = values[at + 6]!;
      const length: number = Math.hypot(x, y, z, w);
      return world(position, {
        x: x / length,
        y: y / length,
        z: z / length,
        w: w / length,
      });
    },
  };
}

interface IFigureReader {
  playback: Playback.ISkeletonTrackPlayback;
  read(row: number): Pose;
  key(frame: number, row: number): Pose;
}
