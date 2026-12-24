import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { ICameraLinks } from "./ICameraLinks";
import { placeCameraLinks } from "./placeCameraLinks";

/**
 * Move a ball of the camera along a straight line past the bodies of one
 * instant and past all that stands still.
 *
 * The ball goes on by its distance to the nearest solid, since nothing can be met
 * sooner. It goes at least the slack, by which it is too large, so a thin thing is
 * not passed through. What a line of sight only touches at its end is what the looked
 * at point stands on, and does not hide it.
 *
 * @param ball Which ball of the links moves: the camera's own or a line of sight.
 * @param excluded Numbers of the bodies that do not count. Absent, all count.
 * @param allowed Ids of the solids that may stand in the way. Absent, none.
 * @returns The first thing in the way, by the id of its solid.
 */
export function sweepStagedCamera(
  links: ICameraLinks,
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
  { from, to, ball, excluded, allowed }: {
    readonly from: IAutoMovieVector3;
    readonly to: IAutoMovieVector3;
    readonly ball: "camera" | "sight";
    readonly excluded?: ReadonlySet<number>;
    readonly allowed?: ReadonlySet<string>;
  },
): IAutoMovieCompilerFilm.ISweep {
  const { slack } = links;
  const places: Float64Array = new Float64Array(7 * links.bodies.links.length);
  placeCameraLinks(links, from, bodies, places);
  function distances(
    { x, y, z }: IAutoMovieVector3,
    solids: ICameraLinks["solids"],
  ): readonly number[] {
    places.set([x, y, z], 7 * links[ball]);
    return AutoMoviePhysicsClearanceReading.read({
      bodies: links.bodies,
      pairs: solids.map(({ link }) => ({ type: "apart", a: links[ball], b: link, gap: 0 })),
      places,
      near: slack,
    }).value.map((reading) => reading?.distance ?? Infinity);
  }
  const near: ICameraLinks["solids"] = links.solids.filter(({ of, id }): boolean =>
    !allowed?.has(id) && (typeof of === "number"
      ? !excluded?.has(of) && bodies[of]!.type === "present"
      : (["x", "y", "z"] as const).every((axis): boolean =>
          of.min[axis] <= Math.max(from[axis], to[axis]) && of.max[axis] >= Math.min(from[axis], to[axis]))));
  if (!near.length) return { type: "clear" };
  const last: readonly number[] = ball === "sight" ? distances(to, near) : [];
  const met: ICameraLinks["solids"] = near.filter((_, i): boolean =>
    !(last[i]! < 0 && last[i]! > -2 * slack));
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const length: number = AutoMovieGeometryVector3.length(way);
  function share(metres: number): number {
    return length === 0 ? 0 : metres / length;
  }
  let free: number = 0;
  for (let metres: number = 0;;) {
    let distance: number = Infinity;
    let obstacle: string = "";
    for (
      const [i, one] of
      distances(AutoMovieGeometryVector3.addScaled(from, way, share(metres)), met).entries()
    )
      if (one < distance) [distance, obstacle] = [one, met[i]!.id];
    if (distance < 0)
      return metres === 0
        ? { type: "initial-overlap", obstacle }
        : { type: "hit", obstacle, safeFraction: share(free), unsafeFraction: share(metres) };
    if (metres >= length) return { type: "clear" };
    free = metres;
    metres = Math.min(length, metres + Math.max(distance, slack));
  }
}
