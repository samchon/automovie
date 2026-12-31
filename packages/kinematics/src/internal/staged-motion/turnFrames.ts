import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { FramePlacer } from "./FramePlacer";
import type { FrameTurner } from "./FrameTurner";
import type { IPlayback } from "./IPlayback";
import { followFrames } from "./followFrames";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Prepare the place of single frames of a written motion.
 *
 * The motion is prepared once for all of them. Frames on one link are placed as one, and what is asked at
 * the same second as before is not placed again. A frame that stays from a moment which the motion does
 * not reach has no place in it. One that cannot be placed for another reason has none either, and that is
 * told.
 *
 * @param producer Name of the service that asks.
 * @param frames The frames, with the numbers of the instants of the motion.
 * @param paths The place of each frame in what was asked.
 * @param tolerance Greatest error of a length, metres.
 */
export function turnFrames(
  producer: string,
  motion: IAutoMovieStagedMotion,
  frames: readonly IAutoMovieResolvedFrame[],
  paths: readonly (readonly (string | number)[])[],
  tolerance: number,
  shared?: IPlayback,
): { readonly turners: readonly FrameTurner[]; readonly errors: readonly StagedFinding[] } {
  if (!frames.length) return { turners: [], errors: [] };
  const seconds: readonly (number | null)[] = motion.instants.map(
    ({ second }) => second,
  );
  const comes = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type !== "derived" ||
      ((frame.moment < 0 ||
      seconds[frame.moment] !== null) &&
      frame.of.every(comes));
  const links: Map<string, number> = new Map();
  const followed: IAutoMovieResolvedFrame[] = [];
  const places: (readonly (string | number)[])[] = [];
  const follow = (frame: IAutoMovieResolvedFrame, index: number): number => {
    places.push(paths[index]!);
    return followed.push(frame) - 1;
  };
  const errors: StagedFinding[] = [];
  const turners: readonly FrameTurner[] = frames.map(
    (frame, index): FrameTurner => {
      if (!comes(frame)) return () => null;
      if (frame.type !== "fixed") {
        const slot: number = follow(frame, index);
        return (second, side) => {
          const placed = placeAt(second, side)[slot];
          return placed
            ? { at: placed.at, angular: placed.velocity.angular }
            : null;
        };
      }
      if (frame.body < 0)
        return () => ({ at: frame.transform, angular: STILL.position });
      const key: string = `${frame.body} ${frame.link}`;
      const slot: number = links.get(key) ?? follow({ ...frame, site: -1, transform: STILL }, index);
      links.set(key, slot);
      return (second, side) => {
        const placed = placeAt(second, side)[slot];
        return placed
          ? {
              at: AutoMovieGeometryRigidTransform.prepareCompose(placed.at)(
                frame.transform,
              ),
              angular: placed.velocity.angular,
            }
          : null;
      };
    },
  );
  const placer: FramePlacer = followed.length === 0
    ? () => []
    : followFrames(
        producer,
        motion,
        followed,
        seconds,
        places,
        tolerance,
        errors,
        shared,
      );
  let last: { readonly second: number; readonly side: AutoMovieCompilerSide; readonly placed: ReturnType<FramePlacer> } | null = null;
  return { turners, errors };

  function placeAt(
    second: number,
    side: AutoMovieCompilerSide,
  ): ReturnType<FramePlacer> {
    if (last?.second !== second || last.side !== side)
      last = { second, side, placed: placer(second, side) };
    return last.placed;
  }
}
