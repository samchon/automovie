import {
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { frameOfLink } from "../frame-moving/frameOfLink";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { velocityOfLink } from "../frame-moving/velocityOfLink";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { writeMovement } from "../piece-joining/writeMovement";
import type { ILooseFollowed } from "./ILooseFollowed";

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
      name: null,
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
            const placed = AutoMovieGeometryLooseSiteOperations.placeLooseSite(
              site,
              gather(sample.loose[part]!),
              gather(sample.looseSpeeds![part]!),
              {
                rotation: frameOfLink(sample.frames, 0).rotation,
                angular: velocityOfLink(sample.velocities!, 0).angular,
              },
            );
            if (placed === null) return [];
            const { at, velocity } = placed;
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
                  linear: speedOfPoint(velocity, arm),
                  angular: velocity.angular,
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
