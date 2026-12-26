import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRigComfort,
} from "@automovie/interface";

import type { IStated } from "../joint-keeping/IStated";
import { comfortOf } from "../joint-keeping/comfortOf";

/**
 * Weigh the freedoms of a part by one rule for every rig.
 *
 * Where a base states values, all freedoms cost alike, except where the base states a cost
 * itself. A turn that several joints share is one freedom, so it costs the same however
 * finely it is cut. A shift costs as much as the turn that moves the farthest site by as
 * many metres. A freedom that nobody states has the comfort of its rig as its cost, which
 * the solve adds, and only the least cost beside it.
 */
export function weighUnknowns(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly part: Pick<IAutoMovieResolvedPart, "unknowns">;
  readonly stated: IStated;
  /** Bodies whose roots are carried rigidly by a holding relation and have no departure cost of their own. */
  readonly carried?: ReadonlySet<number>;
  /** Numbers of the bases that hold at this second. */
  readonly bases: readonly number[];
}): IWeighed {
  const costs: number[] = [];
  const habits: number[] = [];
  const eased: number[] = [];
  for (const { body, root, coordinates } of props.part.unknowns) {
    const { rig } = props.staging.bodies[body]!;
    const turn: number = meanComfort(rig);
    const reach: number = reachOf(rig);
    const shift: number = turn / (reach * reach);
    if (root) {
      const isCarried: boolean = props.carried?.has(body) === true;
      if (isCarried || !props.stated(body, "root")) {
        const range: readonly number[] = [0, 1, 2, 3, 4, 5].map(
          (freedom) => costs.length + freedom,
        );
        habits.push(...range);
        if (isCarried) eased.push(...range);
      }
      costs.push(shift, shift, shift, turn, turn, turn);
    }
    const asked: ReadonlyMap<number, number> = statedCosts(
      props.staging,
      props.bases,
      body,
    );
    for (const coordinate of coordinates) {
      const own: number = rig.coordinates[coordinate]!.unit === "deg"
        ? turn
        : shift;
      if (!props.stated(body, coordinate)) {
        habits.push(costs.length);
        if (comfortOf(rig, coordinate) !== null) eased.push(costs.length);
      }
      costs.push(asked.get(coordinate) ?? own * sharesOf(rig, coordinate));
    }
  }
  // Below a millionth of the greatest cost the sums of the solve lose the small ones.
  const least: number = 1e-6 * Math.max(...costs);
  return {
    costs: Float64Array.from(costs, (cost, freedom) => (eased.includes(freedom)
      ? least
      : Math.max(cost, least))),
    habits: Int32Array.from(habits),
  };
}

/** What a departure costs, and which freedoms nobody has stated. */
interface IWeighed {
  /** In the order of the unknowns: a root as three shifts and three turns, then the coordinates. */
  readonly costs: Float64Array;
  /** Numbers of the freedoms in this order whose value nobody has stated. */
  readonly habits: Int32Array;
}

/** Costs that the bases of a body state for its coordinates. */
function statedCosts(
  staging: IAutoMovieResolvedStaging,
  bases: readonly number[],
  body: number,
): ReadonlyMap<number, number> {
  const costs: Map<number, number> = new Map();
  for (const number of bases) {
    const { statement, bodies, coordinates } = staging.statements[number]!;
    if (statement.type !== "base" || bodies[0] !== body) continue;
    const stated = statement.correction?.costs ?? [];
    // The costs are the last coordinates that a base names.
    const uses: readonly IAutoMovieResolvedCoordinateUse[] = coordinates.slice(
      coordinates.length - stated.length,
    );
    stated.forEach(({ cost }, index): void => {
      for (const coordinate of uses[index]!.coordinates)
        costs.set(coordinate, cost);
    });
  }
  return costs;
}

/**
 * How many times the cost of one freedom a part of a shared turn has, so that all parts
 * together cost as much as one: with parts `s` of the whole and the cost `c` for each,
 * the sum of `c s²` is to be one.
 */
function sharesOf(rig: IAutoMovieResolvedRig, coordinate: number): number {
  for (const { coordinates, shares } of rig.shares) {
    if (!coordinates.includes(coordinate)) continue;
    const parts: readonly number[] = shares === null
      ? Array.from(coordinates, () => 1 / coordinates.length)
      : [...shares];
    return 1 / parts.reduce((sum, part) => sum + part * part, 0);
  }
  return 1;
}

/** Mean comfort of the turning freedoms of a rig, or 1 when it states none. */
function meanComfort(rig: IAutoMovieResolvedRig): number {
  const stated: readonly number[] = rig.coordinates.flatMap((
    { unit },
    coordinate,
  ): readonly number[] => {
    const comfort: IAutoMovieRigComfort | null = unit === "deg" ? comfortOf(rig, coordinate) : null;
    if (comfort === null) return [];
    if (comfort.type === "square") return [(comfort.below + comfort.above) / 2];
    const first = comfort.rows[0]!;
    const last = comfort.rows.at(-1)!;
    // The slope of a square grows by twice its number for each radian.
    return [(last.slope - first.slope) / (2 * AutoMovieGeometryMath.radians(last.at - first.at))];
  });
  const sum: number = stated.reduce((all, one) => all + one, 0);
  return sum > 0 ? sum / stated.length : 1;
}

/** Greatest sum of joint distances from the root to a site, metres. */
function reachOf(rig: IAutoMovieResolvedRig): number {
  const distances: number[] = [];
  rig.links.forEach((link, number): void => {
    distances[number] =
      link.parent === -1
        ? 0
        : distances[link.parent]! + AutoMovieGeometryVector3.length(rig.rig.joints![link.joint]!.frame.position);
  });
  const reach: number = rig.sites.reduce(
    (most, { link }, number) => {
      const site = rig.rig.sites![number]!.on;
      return link === -1 || site.type !== "link"
        ? most
        : Math.max(
            most,
            distances[link]! + AutoMovieGeometryVector3.length(site.frame.position),
          );
    },
    Math.max(...distances),
  );
  // A body without any extent turns and shifts alike.
  return reach > 0 ? reach : 1;
}
