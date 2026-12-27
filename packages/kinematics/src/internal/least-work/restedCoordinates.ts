import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { fillingCoordinates } from "../tree-sweep/fillingCoordinates";

/**
 * Name the coordinates of a rig that may stand at rest while the centre of its mass is read.
 *
 * With `m` of the whole `M` behind a joint and `r` for the longest lever to a mass there, a
 * turn by `a` moves the centre by at most `m / M` times the smaller of `r a` and `2 r`. This
 * holds in every pose of all others, so the sum bounds what several do together. The
 * smallest are taken first, until their sum would be greater than `within`.
 *
 * What fills a room of a link changes both masses, so its channel never rests, neither does a
 * joint with such a link behind it.
 *
 * @param weights The mass of each link.
 * @param within Metres by which the centre may differ.
 */
export function restedCoordinates(
  resolved: IAutoMovieResolvedRig,
  weights: readonly IAutoMovieRigMass[],
  within: number,
): ReadonlySet<number> {
  const { rig, links, coordinates } = resolved;
  // Nobody knows how far what moves by its own mechanics carries its mass.
  if ((rig.loose ?? []).length > 0) return new Set();
  const mass: number = weights.reduce((sum, one) => sum + one.mass, 0);
  if (mass <= 0) return new Set();
  const slides: readonly number[] = links.map((_, link: number): number =>
    coordinates.reduce(
      (sum: number, one: IAutoMovieResolvedCoordinate): number =>
        one.link === link && one.motion === "slide"
          ? sum + Math.max(Math.abs(one.least), Math.abs(one.most))
          : sum,
      0,
    ),
  );

  const loads: Map<number, ILoad> = new Map();
  /** Read it once for all coordinates of a joint. */
  const behind = (link: number): ILoad => {
    let load: ILoad | undefined = loads.get(link);
    if (load === undefined) {
      load = weighBehind(link);
      loads.set(link, load);
    }
    return load;
  };
  const weighBehind = (link: number): ILoad => {
    const reach: Map<number, number> = new Map([[link, slides[link]!]]);
    let [heavy, lever]: [number, number] = [0, 0];
    for (let at: number = link; at <= links[link]!.last; ++at) {
      if (at > link) {
        const { parent, joint } = links[at]!;
        reach.set(
          at,
          reach.get(parent)! + AutoMovieGeometryVector3.length(rig.joints![joint]!.frame.position) + slides[at]!,
        );
      }
      const own: IAutoMovieRigMass = weights[at]!;
      if (own.mass === 0) continue;
      heavy += own.mass;
      lever =
        Math.max(lever, reach.get(at)! + AutoMovieGeometryVector3.length(own.centre));
    }
    return { heavy, lever };
  };
  const shift = (
    { link, motion, least, most, rest }: IAutoMovieResolvedCoordinate,
  ): number => {
    const travel: number = Math.max(most - rest, rest - least);
    if (link < 0 || travel === 0) return 0;
    const { heavy, lever } = behind(link);
    if (heavy === 0 || (lever === 0 && motion !== "slide")) return 0;
    return (heavy /
      mass) *
      (motion === "slide" ? travel : lever * Math.min((travel * Math.PI) / 180, 2));
  };

  const rooms: readonly ReadonlySet<number>[] = links.map((_, link) =>
    fillingCoordinates(resolved, link),
  );
  const filled: readonly number[] = rooms.flatMap(({ size }, link) => (size > 0
    ? [link]
    : []));
  const fills: ReadonlySet<number> = new Set(rooms.flatMap((own) => [...own]));
  const rested: Set<number> = new Set();
  let sum: number = 0;
  const order = coordinates
    .map((one: IAutoMovieResolvedCoordinate, coordinate: number) => ({ coordinate, by: shift(one) }))
    .filter(({ coordinate }) => {
      const { link } = coordinates[coordinate]!;
      return !fills.has(coordinate) &&
        (link < 0 || !filled.some((one) => link <= one && one <= links[link]!.last));
    })
    .sort((a, b): number => a.by - b.by || a.coordinate - b.coordinate);
  for (const { coordinate, by } of order) {
    sum += by;
    if (sum > within) break;
    rested.add(coordinate);
  }
  return rested;
}

/** Mass behind the joint of a link, and its longest lever about it. */
interface ILoad {
  readonly heavy: number;
  readonly lever: number;
}
