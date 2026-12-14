import {
  AutoMovieCoreMotionGroundFit,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Lock a hoof's attitude at each plant, and turn it between plants in swing:
 * each plant's attitude is solved once here, and a read takes the plant's, or
 * slerps between the two plants a swing joins on its minimum-jerk share.
 */
export function prepareLeggedGround(
  ground: IAutoMovieMotionGround | undefined,
  stances: readonly IAutoMovieMotionStride.IStance[],
  rest: IAutoMovieQuaternion,
  contact: IAutoMovieQuaternion,
): (foot: IAutoMovieMotionStride.IFoot) => IAutoMovieQuaternion {
  const yaw: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function flat(heading: number): IAutoMovieQuaternion {
    return AutoMovieCoreQuaternion.multiply(yaw(heading), rest);
  }
  const normalAt: IAutoMovieMotionGround["normal"] = ground?.normal;
  if (normalAt === undefined && ground?.sample === undefined)
    return (foot: IAutoMovieMotionStride.IFoot): IAutoMovieQuaternion =>
      flat(foot.heading);

  // Preserve each contact's own heading relative to the body at rest.
  const sole: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    rest,
    contact,
  );
  const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    sole,
    { x: 0, y: 0, z: 1 },
  );
  const neutral: number = (Math.atan2(forward.x, forward.z) * 180) / Math.PI;
  // IAutoMovieEffector places +Y out of the contacting surface. A sole
  // authored facing down (QUADRUPED_ENTITY_SOLE) opposes the terrain
  // normal. Preserve its forward axis by the same half turn about +Z.
  const outward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    sole,
    { x: 0, y: 1, z: 0 },
  );
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    contact,
  );
  const toLink: IAutoMovieQuaternion = outward.y < 0
    ? AutoMovieCoreQuaternion.multiply({ x: 0, y: 0, z: 1, w: 0 }, inverse)
    : inverse;
  // The contact normal belongs to the same point as its height, as in
  // Godot's RayCast3D hit record (scene/3d/physics/ray_cast_3d.cpp).
  const rotations: (IAutoMovieQuaternion | null)[] = stances.map(
    (stance: IAutoMovieMotionStride.IStance): IAutoMovieQuaternion | null => {
      const normal: IAutoMovieVector3 | null =
        stance.normal === undefined
          ? (normalAt?.call(ground, stance.position.x, stance.position.z) ??
            null)
          : stance.normal;
      return normal === null
        ? null
        : AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreMotionGroundFit.orientation(
              stance.heading + neutral,
              normal,
            ),
            toLink,
          );
    },
  );
  const swings: (((ratio: number) => IAutoMovieQuaternion) | null)[] =
    rotations.map(
      (
        rotation: IAutoMovieQuaternion | null,
        index: number,
      ): ((ratio: number) => IAutoMovieQuaternion) | null => {
        const next: IAutoMovieQuaternion | null | undefined =
          rotations[index + 1];
        if (next === undefined || (rotation === null && next === null))
          return null;
        return AutoMovieCoreQuaternion.prepareSlerp(
          rotation ?? flat(stances[index]!.heading),
          next ?? flat(stances[index + 1]!.heading),
        );
      },
    );
  const { share }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();

  return (foot: IAutoMovieMotionStride.IFoot): IAutoMovieQuaternion => {
    if (foot.planted) return rotations[foot.stance] ?? flat(foot.heading);
    const swing: ((ratio: number) => IAutoMovieQuaternion) | null =
      swings[foot.stance] ?? null;
    return swing === null ? flat(foot.heading) : swing(share(foot.swing));
  };
}
