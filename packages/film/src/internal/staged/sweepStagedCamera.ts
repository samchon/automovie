import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";

import type { ICameraLinks } from "./ICameraLinks";
import { placeCameraLinks } from "./placeCameraLinks";
import { prepareLooseObstacles } from "./prepareLooseObstacles";

/**
 * Move a ball of the camera along a straight line past the bodies of one
 * instant and past all that stands still.
 *
 * The ball goes on by its distance to the nearest solid or loose part, since nothing can
 * be met sooner. It goes at least the slack, by which it is too large, so a thin thing
 * is not passed through. What a line of sight only touches at its end is what the looked
 * at point stands on, and does not hide it.
 *
 * @param ball Which ball of the links moves: the camera's own or a line of sight.
 * @param excluded Numbers of the bodies that do not count. Absent, all count.
 * @param allowed Ids of the solids and loose parts that may stand in the way. Absent, none.
 * @returns The first thing in the way, by its id.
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
  const loose: ReturnType<typeof prepareLooseObstacles> = prepareLooseObstacles(links, { bodies },
    { from, to, ball: slack + (ball === "camera" ? links.radius : 0) })
    .filter(({ id, of }): boolean => !allowed?.has(id) && !excluded?.has(of));
  if (!near.length && !loose.length) return { type: "clear" };
  // What is touched at the end alone lies less than twice the slack inside the ball.
  function stands(distance: number): boolean {
    return distance < 0 && distance > -2 * slack;
  }
  const last: readonly number[] = ball === "sight" && near.length ? distances(to, near) : [];
  const met: ICameraLinks["solids"] = near.filter((_, i): boolean => !stands(last[i]!));
  const soft: typeof loose = loose.filter(({ distance }): boolean => ball === "camera" || !stands(distance(to)));
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const length: number = AutoMovieGeometryVector3.length(way);
  function share(metres: number): number {
    return length === 0 ? 0 : metres / length;
  }
  let free: number = 0;
  for (let metres: number = 0;;) {
    let distance: number = Infinity;
    let obstacle: string = "";
    const at: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(from, way, share(metres));
    for (const [i, one] of (met.length ? distances(at, met) : []).entries())
      if (one < distance) [distance, obstacle] = [one, met[i]!.id];
    for (const { id, distance: read } of soft) {
      const one: number = read(at);
      if (one < distance) [distance, obstacle] = [one, id];
    }
    if (distance < 0)
      return metres === 0
        ? { type: "initial-overlap", obstacle }
        : { type: "hit", obstacle, safeFraction: share(free), unsafeFraction: share(metres) };
    if (metres >= length) return { type: "clear" };
    const next: number = Math.min(length, metres + Math.max(distance, slack));
    // The measured gap certifies the interior of the step. Keep the last
    // slack free of that claim in case the endpoint rounds into the obstacle.
    free = Math.max(metres, next - slack);
    metres = next;
  }
}
