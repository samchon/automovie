import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
  IAutoMovieRigFreedom,
  IAutoMovieRigJoint,
} from "@automovie/interface";

import type { INumberedRig } from "./INumberedRig";
import { findRigNumber } from "./findRigNumber";

type Writable<T> = { -readonly [Key in keyof T]: T[Key] };

/**
 * Give the links, coordinates and couplings of a rig their numbers, for a reader of poses.
 *
 * It tests nothing. A link that the joints do not join to the root, and a coupling that names
 * what the rig does not have, are left out. So are a loop, a latch and a tie that binds for a
 * while or one way: what they do depends on what came before, and no single pose tells that.
 * Whoever admits the rig tells all of it.
 */
export function numberRig(rig: IAutoMovieRig): INumberedRig {
  const joints: readonly IAutoMovieRigJoint[] = rig.joints ?? [];
  const links: Writable<IAutoMovieResolvedLink>[] = [];
  const coordinates: Writable<IAutoMovieResolvedCoordinate>[] = [];
  const freedoms: (IAutoMovieRigFreedom | null)[] = [];
  const behind: Map<string, number[]> = new Map();
  joints.forEach(({ parent }, index): void => {
    const own: number[] | undefined = behind.get(parent);
    if (own) own.push(index);
    else behind.set(parent, [index]);
  });

  const visit = (id: string, parent: number, joint: number): void => {
    const link: number = links.length;
    const first: number = coordinates.length;
    if (joint >= 0) addJoint(joints[joint]!, link);
    const count: number = coordinates.length - first;
    const own: Writable<IAutoMovieResolvedLink> = {
      id,
      parent,
      last: link,
      joint,
      first: count > 0 ? first : -1,
      count,
    };
    links.push(own);
    for (const next of behind.get(id) ?? []) visit(joints[next]!.child, link, next);
    own.last = links.length - 1;
  };
  const carried: ReadonlySet<string> = new Set(joints.map(({ child }) => child));
  const root = rig.links.find(({ id }) => !carried.has(id));
  if (root) visit(root.id, -1, -1);

  for (const { id, unit, range, rest } of rig.channels ?? []) {
    freedoms.push(null);
    coordinates.push({
      of: id,
      axis: null,
      link: -1,
      motion: "channel",
      unit,
      least: range?.least ?? -Infinity,
      most: range?.most ?? Infinity,
      rest,
      by: null,
    });
  }
  freedoms.forEach((freedom, number): void => {
    if (!freedom?.rangeBy) return;
    const { coordinate, rows } = freedom.rangeBy;
    const other: number = findRigNumber(coordinates, coordinate);
    if (other >= 0)
      coordinates[number]!.by = {
        coordinate: other,
        rows: Float64Array.from(rows.flatMap(({ at, least, most }) => [at, least, most])),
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

  function addJoint({ id, motion }: IAutoMovieRigJoint, link: number): void {
    const add = (
      axis: string,
      kind: IAutoMovieResolvedCoordinate["motion"],
      freedom: IAutoMovieRigFreedom,
    ): void => {
      freedoms.push(freedom);
      coordinates.push({
        of: id,
        axis,
        link,
        motion: kind,
        unit: kind === "slide" ? "m" : "deg",
        least: freedom.range?.least ?? -Infinity,
        most: freedom.range?.most ?? Infinity,
        rest: freedom.rest,
        by: null,
      });
    };
    if (motion.type === "axes")
      for (const axis of motion.axes) add(axis.id, axis.motion, axis);
    else {
      add("x", "swing-x", motion.x);
      add("y", "swing-y", motion.y);
      add("twist", "twist", motion.twist);
    }
  }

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
