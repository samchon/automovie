import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICameraLinks } from "./ICameraLinks";
import { placeCameraLinks } from "./placeCameraLinks";
import { prepareLooseObstacles } from "./prepareLooseObstacles";

/**
 * Prepare to move a ball of the camera along straight lines past the bodies of one
 * instant and past all that stands still. The bodies are placed once for all lines.
 *
 * The ball goes on by its distance to the nearest solid or loose part, since nothing can
 * be met sooner. It goes at least the slack, by which it is too large, so a thin thing
 * is not passed through. What a line of sight only touches at its end is what the looked
 * at point stands on, and does not hide it.
 *
 * @returns A function that gives the first thing in the way of a line, by its id.
 */
export function prepareCameraSweep(
  links: ICameraLinks,
  { bodies }: Pick<IAutoMovieStagedSample, "bodies">,
): (line: ILine) => IAutoMovieCompilerFilm.ISweep {
  const { slack } = links;
  const places: Float64Array = new Float64Array(7 * links.count);
  placeCameraLinks(links, bodies, places);
  return ({ from, to, ball, excluded, allowed }) => {
    const { link, pair } = links[ball];
    /** Distances of the ball at a place from the solids of some pairs. */
    function distances(
      { x, y, z }: IAutoMovieVector3,
      pairs: readonly number[],
    ): readonly number[] {
      places.set([x, y, z], 7 * link);
      return links.distances(places, slack, pairs).value.map(
        (reading) => reading?.distance ?? Infinity,
      );
    }
    const near: readonly number[] = links.solids.flatMap((
      { of, id },
      solid,
    ): number[] =>
      !allowed?.has(id) && (typeof of === "number"
        ? !excluded?.has(of) && bodies[of]!.type === "present"
        : (["x", "y", "z"] as const).every((axis): boolean =>
            of.min[axis] <= Math.max(from[axis], to[axis]) && of.max[axis] >= Math.min(from[axis], to[axis])))
        ? [pair + solid]
        : []);
    const loose: ReturnType<typeof prepareLooseObstacles> = prepareLooseObstacles(links, { bodies },
      { from, to, ball: slack + (ball === "camera" ? links.radius : 0) })
      .filter(({ id, of }): boolean => !allowed?.has(id) && !excluded?.has(of));
    if (!near.length && !loose.length) return { type: "clear" };
    // What is touched at the end alone lies less than twice the slack inside the ball.
    function stands(distance: number): boolean {
      return distance < 0 && distance > -2 * slack;
    }
    const last: readonly number[] = ball === "sight" && near.length
      ? distances(to, near)
      : [];
    const met: readonly number[] = near.filter(
      (_, i): boolean => !stands(last[i]!),
    );
    const soft: typeof loose = loose.filter(
      ({ distance }): boolean => ball === "camera" || !stands(distance(to)),
    );
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
    const length: number = AutoMovieGeometryVector3.length(way);
    function share(metres: number): number {
      return length === 0 ? 0 : metres / length;
    }
    let free: number = 0;
    for (let metres: number = 0;;) {
      let distance: number = Infinity;
      let obstacle: string = "";
      const at: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        from,
        way,
        share(metres),
      );
      for (const [i, one] of (met.length ? distances(at, met) : []).entries())
        if (one < distance)
          [distance, obstacle] = [one, links.solids[met[i]! - pair]!.id];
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
  };
}

/** A straight line on which a ball moves. */
interface ILine {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  /** Which ball of the links moves: the camera's own or a line of sight. */
  readonly ball: "camera" | "sight";
  /** Numbers of the bodies that do not count. Absent, all count. */
  readonly excluded?: ReadonlySet<number>;
  /** Ids of the solids and loose parts that may stand in the way. Absent, none. */
  readonly allowed?: ReadonlySet<string>;
}
