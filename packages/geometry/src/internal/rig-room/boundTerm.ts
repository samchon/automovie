import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { IRigFollowBounds } from "./IRigFollowBounds";
import { boundRows } from "./boundRows";

/** Bound one term of a sum, without its factor, while its coordinates lie in a box. */
export function boundTerm(
  { coordinates, tables, times }: IAutoMovieResolvedRig.ISum,
  slot: number,
  room: (coordinate: number) => IAutoMovieRigRange,
): IRigFollowBounds {
  const leader: number = coordinates[slot]!;
  const own: IAutoMovieRigRange = room(leader);
  const table: IAutoMovieResolvedRig.IRows | null = tables?.[slot] ?? null;
  const { least, most, way, steepest } = table === null
    ? { ...own, way: own.most - own.least, steepest: 1 }
    : boundRows(table, own);
  const other: number = times?.[slot] ?? -1;
  if (other < 0) return { least, most, leaders: [{ leader, way, steepest }] };
  const by: IAutoMovieRigRange = room(other);
  const corners: readonly number[] = [
    multiply(least, by.least),
    multiply(least, by.most),
    multiply(most, by.least),
    multiply(most, by.most),
  ];
  const [size, largest]: readonly [number, number] = [
    Math.max(Math.abs(least), Math.abs(most)),
    Math.max(Math.abs(by.least), Math.abs(by.most)),
  ];
  return {
    least: Math.min(...corners),
    most: Math.max(...corners),
    leaders: [
      {
        leader,
        way: multiply(way, largest),
        steepest: multiply(steepest, largest),
      },
      {
        leader: other,
        way: multiply(size, by.most - by.least),
        steepest: size,
      },
    ],
  };
}

/** Product in which nothing stays nothing beside what has no end. */
function multiply(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : a * b;
}
