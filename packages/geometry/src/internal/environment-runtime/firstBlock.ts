import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieMotionObstacleAperture,
  IAutoMoviePassageObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { add, scale, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import { passageStretch } from "./passageStretch";

/**
 * Find the first solid that stops what goes straight from one point to another. A solid
 * is met over the stretch in which its footprint lies within the breadth of the way, and
 * it lets through what fits one of its openings over that whole stretch.
 *
 * @param tell Hears of each statement that cannot be followed. The solid or the opening is
 *   then read as its finding says, and every other one is measured. Without it the first
 *   such statement throws.
 * @param broken Solids that hold a number that is none. They are left out, told elsewhere.
 */
export function firstBlock(
  { from, to, need, obstacles }: IAutoMovieCompilerEnvironment.IPassage,
  tell: (fault: EnvironmentFault) => void = (fault) => {
  throw fault;
},
  broken: ReadonlySet<number> = new Set(),
): IAutoMoviePassageObstacle.IBlock | null {
  const travel: IAutoMovieVector3 = subtract(to, from);
  const distance: number = hypotBinary64(travel.x, travel.z);
  // Horizontal travel distance between distant endpoints can overflow to Infinity.
  if (distance === Infinity) {
    tell(
      new EnvironmentFault(
        ["to"],
        "The way is longer than a number can state, so nothing on it is measured.",
      ),
    );
    return null;
  }
  if (need.height <= 0) {
    tell(
      new EnvironmentFault(
        ["need", "height"],
        "What has no height meets nothing.",
        undefined,
        undefined,
        need.height,
      ),
    );
    return null;
  }
  if (need.breadth < 0) tell(new EnvironmentFault(["need", "breadth"], "A breadth below zero is read as none.",
    undefined, undefined, need.breadth));
  const breadth: number = Math.max(0, need.breadth);
  const forward: IAutoMovieVector3 = distance
    ? { x: travel.x / distance, y: 0, z: travel.z / distance }
    : { x: 0, y: 0, z: 1 };
  let best: IAutoMoviePassageObstacle.IBlock | null = null;
  for (const [i, obstacle] of obstacles.entries()) {
    if (broken.has(i)) continue;
    const { subject } = obstacle;
    const openings: IAutoMovieMotionObstacleAperture[] = apertures(obstacle, i);
    if (obstacle.bottom > obstacle.top)
      tell(new EnvironmentFault(["obstacles", i, "top"], `${subject} ends below its start, so it is read from the lower to the upper height.`));
    if (
      Math.min(obstacle.bottom, obstacle.top) >= need.height ||
      Math.max(obstacle.bottom, obstacle.top) <= 0
    )
      continue;
    if (!obstacle.footprint.length) {
      tell(
        new EnvironmentFault(
          ["obstacles", i, "footprint"],
          `${subject} has no corner, so it stands nowhere.`,
        ),
      );
      continue;
    }
    const met = passageStretch(
      obstacle.footprint,
      from,
      forward,
      distance,
      breadth,
    );
    if (!met || (best && best.distance <= met.start)) continue;
    const { start, end } = met;
    const at: IAutoMovieVector3 = distance
      ? add(from, scale(travel, start / distance))
      : { ...from };
    let blocked: IAutoMoviePassageObstacle.IBlock | null = {
      subject,
      at,
      distance: start,
      cause: "solid",
    };
    for (const { id, at: sill, across, width, height } of openings) {
      const offset: number = (at.x -
        sill.x) * across.x +
        (at.z -
        sill.z) * across.z;
      const far: number = offset +
        (end -
        start) * (forward.x * across.x +
        forward.z * across.z);
      const has: number = width - 2 * Math.max(Math.abs(offset), Math.abs(far));
      if (has < 0 || sill.y > at.y) continue;
      const headroom: number = sill.y + height - at.y;
      if (has >= breadth && headroom >= need.height) {
        blocked = null;
        break;
      }
      const narrow: boolean = has < breadth;
      blocked = { subject, at, distance: start, aperture: id, cause: narrow ? "narrow" : "headroom",
        short: narrow ? { has, needs: breadth } : { has: headroom, needs: need.height } };
    }
    if (blocked) best = blocked;
  }
  return best;

  /** The openings that something can go through, each along a level direction of length one. */
  function apertures(
    { apertures: stated = [] }: IAutoMovieCompilerEnvironment.IObstacle,
    i: number,
  ): IAutoMovieMotionObstacleAperture[] {
    return stated.flatMap((opening, k) => {
      const { id, across, width, height } = opening;
      const wrong = (field: string, reason: string): void =>
        tell(
          new EnvironmentFault(["obstacles", i, "apertures", k, field], reason),
        );
      if (width <= 0 || height <= 0) {
        wrong(
          width <= 0 ? "width" : "height",
          `Opening ${id} has no clear size, so it counts as closed.`,
        );
        return [];
      }
      const level: number = hypotBinary64(across.x, across.z);
      const off: number = Math.max(Math.abs(across.y), Math.abs(level - 1));
      if (off <= weldDistance(1)) return [opening];
      if (level === 0 || level === Infinity) {
        wrong(
          "across",
          `Opening ${id} runs along no level direction, so it counts as closed.`,
        );
        return [];
      }
      if (!(off <= UNIT_TOLERANCE))
        wrong(
          "across",
          `Opening ${id} is read along the level direction of length one.`,
        );
      return [
        {
          ...opening,
          across: { x: across.x / level, y: 0, z: across.z / level },
        },
      ];
    });
  }
}
