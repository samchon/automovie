import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieKinematicsReach } from "@automovie/kinematics";

import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { frameMotion } from "./frameMotion";
import { massAt } from "./massAt";
import { readPose } from "./readPose";

/**
 * Bound the height of a common mass by what the joints between the root and each contact can
 * span, or answer `null` when nothing bounds it.
 *
 * No pose brings the root further from a contact than its chain is long. The mass lies above
 * the root as in the movement so far. Only contacts at rest bound a height that is one number
 * for the whole phase.
 *
 * @param up Unit direction against the weight.
 */
export function reachHeights(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, isLed }: Pick<IMassGroup, "body" | "isLed">,
  { bodies, contacts, interval }: IMassGroup.IPhase,
  up: IAutoMovieVector3,
): IAutoMovieStagingResult<readonly [number, number] | null> {
  const { passes, staging } = timed;
  const { rig } = staging.bodies[body]!;
  const frames: readonly IAutoMovieResolvedFrameFixed[] = contacts.flatMap(({ at: { relation }, moves }) =>
    moves !== null
      ? []
      : staging.statements[relation]!.frames
          .slice(0, 2)
          .flatMap((frame) => (frame.type === "fixed" && frame.body === body && frame.link !== -1 ? [frame] : [])),
  );
  if (!isLed || frames.length === 0) return { success: true, value: null };
  const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes, staging, pieces, bodies, second: interval.start, side: "right",
  });
  if (!pose.success) return pose;
  const mass: IAutoMovieStagingResult<IMassState> = massAt(passes, staging, pose.value, bodies);
  if (!mass.success) return mass;
  const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, frames, interval.start, "right");
  if (!placed.success) return placed;
  const { root, values }: IAutoMovieResolvedPose.IBody = pose.value.bodies.find((one) => one.body === body)!;
  const above: number = AutoMovieGeometryVector3.dot(
    AutoMovieGeometryVector3.subtract(mass.value.centre, root.position),
    up,
  );
  let [least, most]: [number, number] = [-Infinity, Infinity];
  for (const [index, { link, transform }] of frames.entries()) {
    const reach: IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> = passes.boundReach({
      rig,
      from: { link, transform },
      to: { link: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      free: null,
      values,
    });
    if (!reach.success) return reach;
    const height: number = above + AutoMovieGeometryVector3.dot(placed.value[index]!.at.position, up);
    least = Math.max(least, height - reach.value.most);
    most = Math.min(most, height + reach.value.most);
  }
  // Contacts that no height serves together are told by the poses, with the joint that lacks.
  return { success: true, value: least <= most && most < Infinity ? [least, most] : null };
}
