import type {
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IStated } from "../joint-keeping/IStated";
import { comfortOf } from "../joint-keeping/comfortOf";
import type { IRigWeight } from "./IRigWeight";
import { weighRig } from "./weighRig";

/**
 * Weigh the freedoms of a part by one rule for every rig.
 *
 * Where a base states values, all freedoms cost alike, except where the base states a cost
 * itself. A freedom that nobody states has the comfort of its rig as its cost, which
 * the solve adds, and only the least cost beside it.
 *
 * Bodies that are solved together count by one measure. A turn has it by itself, and a metre costs each of
 * them as much as the one of the greatest reach. By its own reach a metre of a small thing would cost so much
 * more that the arm that pushes it would yield instead.
 */
export function weighUnknowns(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly part: Pick<IAutoMovieResolvedPart, "unknowns">;
  readonly stated: IStated;
  /** Bodies whose roots are carried rigidly by a holding relation and have no departure cost of their own. */
  readonly carried?: ReadonlySet<number>;
  /** Numbers of the bases that hold at this second. */
  readonly bases: readonly number[];
  /** The rigs that were weighed before. Any other one is weighed here. */
  readonly weights?: ReadonlyMap<IAutoMovieResolvedRig, IRigWeight>;
}): IWeighed {
  const costs: number[] = [];
  const habits: number[] = [];
  const eased: number[] = [];
  const rigs: readonly IRigWeight[] = props.part.unknowns.map(({ body }) => {
    const { rig } = props.staging.bodies[body]!;
    return props.weights?.get(rig) ?? weighRig(rig);
  });
  const metre: number = Math.min(...rigs.map(({ shift }) => shift));
  for (
    const [index, { body, root, coordinates }] of
    props.part.unknowns.entries()
  ) {
    const { rig } = props.staging.bodies[body]!;
    const { turn, shift, coordinates: own } = rigs[index]!;
    if (root) {
      const isCarried: boolean = props.carried?.has(body) === true;
      if (isCarried || !props.stated(body, "root")) {
        const range: readonly number[] = [0, 1, 2, 3, 4, 5].map(
          (freedom) => costs.length + freedom,
        );
        habits.push(...range);
        if (isCarried) eased.push(...range);
      }
      costs.push(metre, metre, metre, turn, turn, turn);
    }
    const asked: ReadonlyMap<number, number> = statedCosts(
      props.staging,
      props.bases,
      body,
    );
    for (const coordinate of coordinates) {
      if (!props.stated(body, coordinate)) {
        habits.push(costs.length);
        if (comfortOf(rig, coordinate) !== null) eased.push(costs.length);
      }
      const stated: number | undefined = asked.get(coordinate);
      costs.push(
        stated ?? own[coordinate]! * (rig.coordinates[coordinate]!.unit === "deg" ? 1 : metre / shift),
      );
    }
  }
  // Below a millionth of the greatest cost the sums of the solve lose the small ones.
  const least: number = 1e-6 * Math.max(...costs);
  const easy: ReadonlySet<number> = new Set(eased);
  return {
    costs: Float64Array.from(costs, (cost, freedom) => (easy.has(freedom)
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
