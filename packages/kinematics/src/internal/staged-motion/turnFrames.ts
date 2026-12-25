import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { FramePlacer } from "./FramePlacer";
import type { FrameTurner } from "./FrameTurner";
import { followFrames } from "./followFrames";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Prepare the place of single frames of a written motion, each to be read alone.
 *
 * Frames on one link share its reader, so a ground on which much stands is prepared once. A
 * frame that stays from a moment which the motion does not reach has no place in it. One
 * that cannot be placed for another reason has none either, and that is told.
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
): { readonly turners: readonly FrameTurner[]; readonly errors: readonly StagedFinding[] } {
  const seconds: readonly (number | null)[] = motion.instants.map(
    ({ second }) => second,
  );
  const comes = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type !== "derived" ||
      ((frame.moment < 0 ||
      seconds[frame.moment] !== null) &&
      frame.of.every(comes));
  const links: Map<string, FramePlacer> = new Map();
  const turners: FrameTurner[] = [];
  const errors: StagedFinding[] = [];
  for (const [index, frame] of frames.entries()) {
    if (!comes(frame)) {
      turners.push(() => null);
      continue;
    }
    if (frame.type === "fixed" && frame.body < 0) {
      turners.push(() => ({ at: frame.transform, angular: STILL.position }));
      continue;
    }
    const key: string | null = frame.type === "fixed"
      ? `${frame.body} ${frame.link}`
      : null;
    let placer: FramePlacer | undefined = key === null
      ? undefined
      : links.get(key);
    if (!placer) {
      const followed: IAutoMovieResolvedFrame = frame.type === "fixed"
        ? { ...frame, site: -1, transform: STILL }
        : frame;
      placer =
        followFrames(producer, motion, [followed], seconds, [paths[index]!], tolerance, errors);
      if (key !== null) links.set(key, placer);
    }
    const place: FramePlacer = placer;
    turners.push((second, side) => {
      const [placed] = place(second, side);
      if (!placed) return null;
      const { at, velocity: { angular } } = placed;
      return {
        at: frame.type === "fixed"
          ? AutoMovieGeometryRigidTransform.prepareCompose(at)(frame.transform)
          : at,
        angular,
      };
    });
  }
  return { turners, errors };
}
