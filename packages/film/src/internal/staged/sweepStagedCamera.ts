import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  type AutoMoviePhysicsClearanceProof,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";

import type { ICameraLinks } from "./ICameraLinks";
import { placeCameraLinks } from "./placeCameraLinks";

/**
 * Move a ball of the camera along a straight line past the bodies of one
 * instant.
 *
 * The ball goes on by its distance to the nearest solid, since nothing can be met
 * sooner. It goes at least the slack, by which it is too large, so a thin thing is
 * not passed through.
 *
 * @param ball Which ball of the links moves: the camera's own or a line of sight.
 * @param excluded Numbers of the bodies that do not count. Absent, all count.
 * @param allowed Links that may stand in the way, as `body/link`. Absent, none.
 * @returns The first thing in the way. An obstacle is a link, `body/link`.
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
  const asked: ICameraLinks["solids"] = links.solids.filter(({ body, id }): boolean =>
    !excluded?.has(body) && bodies[body]!.type === "present" && !allowed?.has(id));
  if (!asked.length) return { type: "clear" };
  const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = asked.map(({ link }) =>
    ({ type: "apart", a: links[ball], b: link, gap: 0 }));
  const places: Float64Array = new Float64Array(7 * links.bodies.links.length);
  placeCameraLinks(links, from, bodies, places);
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(to, from);
  const length: number = AutoMovieGeometryVector3.length(way);
  function share(metres: number): number {
    return length === 0 ? 0 : metres / length;
  }
  let free: number = 0;
  for (let metres: number = 0;;) {
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(from, way, share(metres));
    places.set([x, y, z], 7 * links[ball]);
    const read: IAutoMovieStagingResult<
      readonly AutoMoviePhysicsClearanceReading.IReading[],
      readonly (AutoMoviePhysicsClearanceReading.IReading | null)[]
    > = AutoMoviePhysicsClearanceReading.read({ bodies: links.bodies, pairs, places });
    if (!read.success)
      return { type: "uncertain", interval: [share(free), 1], reason: read.errors[0]!.reason };
    let nearest: number = 0;
    for (const [i, { distance }] of read.value.entries())
      if (distance < read.value[nearest]!.distance) nearest = i;
    const { distance } = read.value[nearest]!;
    const obstacle: string = asked[nearest]!.id;
    if (distance < 0)
      return metres === 0
        ? { type: "initial-overlap", obstacle }
        : { type: "hit", obstacle, safeFraction: share(free), unsafeFraction: share(metres) };
    if (metres >= length) return { type: "clear" };
    free = metres;
    metres = Math.min(length, metres + Math.max(distance, links.slack));
  }
}
