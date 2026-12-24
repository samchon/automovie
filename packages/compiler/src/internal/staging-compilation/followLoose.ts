import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsMotionPlaying,
  type AutoMovieKinematicsFrameReading,
} from "@automovie/kinematics";

import type { ILooseFollowed } from "./ILooseFollowed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { writeMovement } from "./writeMovement";

/**
 * Follow frames on loose parts through a finished movement, where the motion of it would play them.
 *
 * A part that nothing has run there keeps its rest shape on its body. At a second at which the points
 * around a site tell no attitude, and where its body does not exist, the frame has no entry.
 *
 * @param movement The movement with its runs.
 */
export function followLoose(
  timed: ITimed,
  movement: Pick<IMovement, "pieces" | "masses" | "runs">,
  frames: readonly IAutoMovieResolvedFrameLoose[],
): IAutoMovieStagingResult<ILooseFollowed> {
  if (frames.length === 0)
    return { success: true, value: { bends: [], placeAt: () => [] } };
  const written: IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> = writeMovement(
    timed,
    movement,
    {
      part: "/loose",
      loose: movement.runs.map(({ run }) => run),
    },
  );
  if (written.value === null)
    return { success: false, value: null, errors: written.success ? [] : written.errors };
  const motion: IAutoMovieStagedMotion = written.value;
  const player: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare> = AutoMovieKinematicsMotionPlaying.prepare(
    {
      motion,
      bodies: Int32Array.from(new Set(frames.map(({ body }) => body))).sort(),
    },
  );
  if (player.value === null)
    return { success: false, value: null, errors: player.success ? [] : player.errors };
  const { read } = player.value;

  const followed = frames.flatMap((frame) => {
    const { rig } = timed.staging.bodies[frame.body]!;
    const { on } = rig.rig.sites![frame.site]!;
    const { loose: part } = rig.sites[frame.site]!;
    const matter = rig.rig.loose?.[part];
    // Where such a site is read from the rig, its fault is told there.
    if (on.type !== "loose" || matter === undefined || matter.type === "joints")
      return [];
    const blocks: readonly IAutoMovieStagedLoose[] = motion.bodies[frame.body]!.loose.filter((
      one,
    ) => one.part === part);
    return [{ frame, part, blocks, sites: AutoMovieGeometryLooseSiteOperations.followLooseSite(matter, on.points, blocks, on.rotation) }];
  });
  return {
    success: true,
    value: {
      bends: followed.flatMap(({ blocks }) =>
        blocks.flatMap(({ interval: { start, end }, step, points, places }) => [
          end,
          ...Array.from({ length: places.length / (3 * points) }, (_, at) => Math.min(end, start + at * step)),
        ]),
      ),
      placeAt: (second, side) => {
        const { bodies } = read({ second, side, rates: true });
        return followed.flatMap(
          (
            { frame, part, blocks, sites },
          ): readonly AutoMovieKinematicsFrameReading.ILoose[] => {
            const sample: IAutoMovieStagedSampleBody = bodies[frame.body]!;
            const site = sites[blockAt(blocks, second, side)];
            if (sample.type !== "present" || !site) return [];
            const gather = (values: Float32Array): Float64Array =>
              Float64Array.from(
                [...site.points].flatMap((point) => [
                  values[3 * point]!,
                  values[3 * point + 1]!,
                  values[3 * point + 2]!,
                ]),
              );
            const [, , , x, y, z, w] = sample.frames;
            const [, , , turnX, turnY, turnZ] = sample.velocities!;
            const placed = AutoMovieGeometryLooseSiteOperations.placeLooseSite(
              site,
              gather(sample.loose[part]!),
              gather(sample.looseSpeeds![part]!),
              {
                rotation: { x: x!, y: y!, z: z!, w: w! },
                angular: { x: turnX!, y: turnY!, z: turnZ! },
              },
            );
            if (placed === null) return [];
            const { at, velocity: { linear, angular } } = placed;
            const arm = AutoMovieGeometryQuaternion.rotateVector(
              at.rotation,
              frame.transform.position,
            );
            return [
              {
                frame,
                at: AutoMovieGeometryRigidTransform.prepareCompose(at)(
                  frame.transform,
                ),
                velocity: {
                  linear: AutoMovieGeometryVector3.addScaled(
                    linear,
                    AutoMovieGeometryVector3.cross(angular, arm),
                    AutoMovieGeometryMath.radians(1),
                  ),
                  angular,
                },
              },
            ];
          },
        );
      },
    },
  };
}

/** Number of the block that holds at a second as seen from one side. Outside of all of them the nearest one holds. */
function blockAt(
  blocks: readonly IAutoMovieStagedLoose[],
  second: number,
  side: AutoMovieCompilerSide,
): number {
  return Math.max(
    0,
    blocks.filter(({ interval: { start } }) => (side === "right" ? start <= second : start < second)).length - 1,
  );
}
