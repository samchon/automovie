import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IRigLayout } from "../rig-reading/IRigLayout";
import type { IRigNames } from "../rig-reading/IRigNames";
import { layRigOut } from "../rig-reading/layRigOut";
import { numberRigNames } from "../rig-reading/numberRigNames";
import { openReport } from "../rig-reading/openReport";
import type { INumberedRig } from "./INumberedRig";
import { findRigNumber } from "./findRigNumber";

/**
 * Give the links, coordinates and couplings of a rig their numbers, for a reader of poses.
 *
 * It tests nothing. A link that the joints do not join to the root, and a coupling that names
 * what the rig does not have, are left out. So are a loop, a latch and a tie that binds for a
 * while or one way: what they do depends on what came before, and no single pose tells that.
 * Whoever admits the rig tells all of it.
 */
export function numberRig(rig: IAutoMovieRig): INumberedRig {
  const names: IRigNames = numberRigNames(rig, openReport());
  const layout: IRigLayout = layRigOut(rig, names, orderLinks(rig, names));
  const { links } = layout;
  const coordinates: readonly IAutoMovieResolvedCoordinate[] = layout.coordinates.map((one, number) => {
    const { coordinate, rows } = layout.freedoms[number]?.rangeBy ?? {};
    const other: number = coordinate ? findRigNumber(layout.coordinates, coordinate) : -1;
    return other < 0 ? one : {
      ...one,
      by: {
        coordinate: other,
        rows: Float64Array.from(rows!.flatMap(({ at, least, most }) => [at, least, most])),
      },
    };
  });
  return {
    rig,
    links,
    coordinates,
    couplings: (rig.couplings ?? []).flatMap((coupling) => {
      const read: IAutoMovieResolvedRig.ICoupling | null = readCoupling(coupling);
      return read ? [read] : [];
    }),
  };

  /** Numbers of a coordinate, or of all parts of a share. Empty when nothing has the name. */
  function find(name: IAutoMovieRigCoordinate): readonly number[] {
    const parts: readonly IAutoMovieRigCoordinate[] = rig.shares
      ?.find(({ id }) => id === name.of)
      ?.parts.map(({ coordinate }) => coordinate) ?? [name];
    const found: readonly number[] = parts.map((one) => findRigNumber(coordinates, one));
    return found.includes(-1) ? [] : found;
  }

  function readCoupling(
    coupling: IAutoMovieRigCoupling,
  ): IAutoMovieResolvedRig.ICoupling | null {
    if (coupling.type === "loop" || coupling.type === "latch") return null;
    if (coupling.while || coupling.at || ("oneWay" in coupling && coupling.oneWay))
      return null;
    if (coupling.type === "sum") {
      const { terms, range } = coupling;
      const read = terms.map(({ coordinate, factor, table, times }) => {
        const by: readonly number[] = times ? find(times) : [-1];
        const rows: IAutoMovieResolvedRig.IRows | null = table
          ? {
              rows: Float64Array.from(table.rows.flatMap(({ at, value }) => [at, value])),
              repeats: table.repeats === true,
            }
          : null;
        return find(coordinate).flatMap((number) =>
          by.map((other) => ({ number, factor, rows, other })),
        );
      });
      if (read.some((term) => term.length === 0)) return null;
      const all = read.flat();
      return {
        type: "sum",
        coordinates: Int32Array.from(all, ({ number }) => number),
        factors: Float64Array.from(all, ({ factor }) => factor),
        ...(all.some(({ rows }) => rows) && { tables: all.map(({ rows }) => rows) }),
        ...(all.some(({ other }) => other >= 0) && {
          times: Int32Array.from(all, ({ other }) => other),
        }),
        ...range,
      };
    }
    const follower: number = findRigNumber(coordinates, coupling.follower);
    if (follower < 0) return null;
    if (coupling.type === "swing") {
      const ball: number = coordinates.findIndex(
        ({ of, motion }) => of === coupling.ball && motion === "swing-x",
      );
      return ball < 0
        ? null
        : {
            type: "swing",
            ball,
            from: coupling.from,
            follower,
            rows: Float64Array.from(
              coupling.rows.flatMap((row) => [row.angle, row.follower]),
            ),
          };
    }
    const leader: number = findRigNumber(coordinates, coupling.leader);
    if (leader < 0) return null;
    if (coupling.type === "table")
      return {
        type: "table",
        leader,
        follower,
        rows: Float64Array.from(
          coupling.rows.flatMap((row) => [row.leader, row.follower]),
        ),
        ...(coupling.repeats && { repeats: true as const }),
      };
    const { crank, rod, offset = 0, dead = 0 } = coupling;
    return { type: "rod", leader, follower, crank, rod, offset, dead };
  }
}

/**
 * The links that hang on the first one that no joint carries, depth first, by their numbers.
 *
 * Only the first joint that leads to a link carries it. So each link stands there once, whatever
 * ring the joints close.
 */
function orderLinks({ links, joints = [] }: IAutoMovieRig, { frames }: IRigNames): readonly number[] {
  const numberOf = (id: string): number => {
    const found = frames.get(id);
    return found?.kind === "link" ? found.index : -1;
  };
  const carried: Set<number> = new Set();
  const behind: Map<number, number[]> = new Map();
  for (const { parent, child } of joints) {
    const [above, below]: readonly [number, number] = [numberOf(parent), numberOf(child)];
    if (below < 0 || carried.has(below)) continue;
    carried.add(below);
    if (behind.has(above)) behind.get(above)!.push(below);
    else behind.set(above, [below]);
  }
  const root: number = links.findIndex(({ id }, link) => numberOf(id) === link && !carried.has(link));
  const order: number[] = [];
  const open: number[] = root < 0 ? [] : [root];
  while (open.length > 0) {
    const link: number = open.pop()!;
    order.push(link);
    open.push(...(behind.get(link) ?? []).reverse());
  }
  return order;
}
