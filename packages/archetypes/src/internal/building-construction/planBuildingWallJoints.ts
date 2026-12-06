import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBuildingWallEnd } from "./IBuildingWallEnd";
import type { IBuildingWallJoints } from "./IBuildingWallJoints";
import type { IBuildingWallTrim } from "./IBuildingWallTrim";
import type { IBuildingWallsWall } from "./IBuildingWallsWall";

/**
 * Plan a beveled wall junction only where noncollinear edge caps meet.
 *
 * At a junction each wall's solid stops where every other wall's slab there
 * has left it: half the thickness times `cot(theta / 2)` for walls `theta`
 * apart, which is half the thickness at a right angle and nothing for walls in
 * line, and no less than half the thickness times `sin(theta)`, so a wide
 * angle's cap clears the other wall's side. The junction is the hull of the
 * walls' side faces at the point and their stopped caps: it fills the corner
 * the walls left, touching each wall's cap rather than overlapping its solid,
 * with the bevel of the uncut walls' outside corner.
 */
export function planBuildingWallJoints(
  walls: readonly IBuildingWallsWall[],
  thickness: number,
): IBuildingWallJoints {
  const half: number = thickness / 2;
  // The ends at each junction, found by the junction's point.
  const ends: { key: string; list: IBuildingWallEnd[] }[] = [];
  for (const [place, wall] of walls.entries()) {
    const length: number = Math.hypot(
      wall.to.x - wall.from.x,
      wall.to.y - wall.from.y,
    );
    for (const [side, at, sign] of [
      ["from", wall.from, 1],
      ["to", wall.to, -1],
    ] as const) {
      const key: string = `${at.x},${at.y}`;
      let junction: { key: string; list: IBuildingWallEnd[] } | undefined =
        ends.find((each: { key: string }): boolean => each.key === key);
      if (junction === undefined) {
        junction = { key, list: [] };
        ends.push(junction);
      }
      const list: IBuildingWallEnd[] = junction.list;
      list.push({
        wall: place,
        side,
        point: AutoMovieEngineVector3.create(at.x, 0, at.y),
        along: AutoMovieEngineVector3.create(
          (sign * (wall.to.x - wall.from.x)) / length,
          0,
          (sign * (wall.to.y - wall.from.y)) / length,
        ),
      });
    }
  }
  const trims: (IBuildingWallTrim | undefined)[] = [];
  const hulls: { key: string; hull: IAutoMovieVector3[] }[] = [];
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();
  for (const { key, list } of ends) {
    const sides = (end: IBuildingWallEnd, from: number): IAutoMovieVector3[] => {
      const center: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        end.point,
        end.along,
        from,
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        -end.along.z * half,
        0,
        end.along.x * half,
      );
      return [
        AutoMovieEngineVector3.add(center, across),
        AutoMovieEngineVector3.subtract(center, across),
      ];
    };
    const faces: IAutoMovieVector3[] = list.flatMap(
      (end: IBuildingWallEnd): IAutoMovieVector3[] => sides(end, 0),
    );
    if (hullOf(faces).length < 3) continue;
    const caps: IAutoMovieVector3[] = [];
    for (const end of list) {
      let stop: number = 0;
      for (const other of list) {
        if (other === end) continue;
        const cosine: number = AutoMovieEngineVector3.dot(
          end.along,
          other.along,
        );
        const sine: number = Math.sqrt(Math.max(0, 1 - cosine * cosine));
        if (sine === 0) continue;
        stop = Math.max(stop, half * Math.max((1 + cosine) / sine, sine));
      }
      const trim: IBuildingWallTrim = trims[end.wall] ?? { from: 0, to: 0 };
      trim[end.side] = stop;
      trims[end.wall] = trim;
      caps.push(...sides(end, stop));
    }
    hulls.push({
      key,
      hull: hullOf([...faces, ...caps]),
    });
  }
  return { trims, hulls };
}
