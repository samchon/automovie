import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { fitCurve } from "../curve-writing/fitCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { bendsOf } from "../frame-owners/bendsOf";
import type { ITimed } from "../leg-solving/ITimed";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massAt } from "./massAt";

/**
 * Bound the height of a common mass by what the joints between the root and each contact can
 * span, or answer `null` when nothing bounds it.
 *
 * No pose brings the root further from a contact than its chain is long. The mass lies above
 * the root as in the movement so far. Where that or a contact moves, the bounds are the widest
 * of the phase, so they forbid no height that is right at one of its seconds.
 *
 * The bounds always leave a height, since the pose from which they are read has one. Contacts
 * that no pose serves together are told where that pose is solved.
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
  const frames: readonly IAutoMovieResolvedFrameFixed[] = contacts.flatMap((
    { at: { relation } },
  ) =>
    staging.statements[relation]!.frames
      .slice(0, 2)
      .flatMap((frame) => (frame.type === "fixed" && frame.body === body && frame.link !== -1 ? [frame] : [])),
  );
  if (!isLed || frames.length === 0) return { success: true, value: null };
  const seconds: readonly number[] = secondsWithin(
    interval,
    bendsOf(staging, pieces, bodies),
  );

  let [least, most]: [number, number] = [-Infinity, Infinity];
  for (const frame of frames) {
    const reach: IAutoMovieStagingResult<AutoMovieKinematicsReach.IReach> = passes.boundReach(
      {
        rig,
        from: { link: frame.link, transform: frame.transform },
        to: {
          link: 0,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        free: null,
        values: Float64Array.from(rig.coordinates, ({ rest }) => rest),
      },
    );
    if (!reach.success) return reach;
    const height: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
      kind: "scalar",
      seconds,
      read: (second, side) => readHeight(frame, second, side),
      tolerance: staging.staging.tolerance.distance,
      name: "The height of a mass over its contact",
      tell: passes.tell,
    });
    if (!height.success) return height;
    const { times, coefficients } = height.value;
    let [low, high]: [number, number] = [Infinity, -Infinity];
    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients,
        4 * piece,
        0,
        times[piece + 1]! - times[piece]!,
      );
      low = Math.min(low, range.least);
      high = Math.max(high, range.greatest);
    }
    least = Math.max(least, low - reach.value.most);
    most = Math.min(most, high + reach.value.most);
  }
  return { success: true, value: most < Infinity ? [least, most] : null };

  /** The height that the mass has when the root lies as high as a frame. */
  function readHeight(
    frame: IAutoMovieResolvedFrameFixed,
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<Parameters<typeof fitCurve>[0]["read"]> {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    if (!pose.success) return pose;
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodies,
    );
    if (!mass.success) return mass;
    const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frame],
      second,
      side,
    );
    if (!placed.success) return placed;
    const { root, velocity }: IAutoMovieResolvedPose.IBody = pose.value.bodies.find(
      (one) => one.body === body,
    )!;
    const { at, velocity: moving }: IMoving = placed.value[0]!;
    const sum = (
      centre: IAutoMovieVector3,
      own: IAutoMovieVector3,
      contact: IAutoMovieVector3,
    ): number =>
      AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.add(
          AutoMovieGeometryVector3.subtract(centre, own),
          contact,
        ),
        up,
      );
    return {
      success: true,
      value: {
        values: Float64Array.of(
          sum(mass.value.centre, root.position, at.position),
        ),
        rates: Float64Array.of(
          sum(mass.value.velocity, velocity!.linear, moving.linear),
        ),
      },
    };
  }
}
