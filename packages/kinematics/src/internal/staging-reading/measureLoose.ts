import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseJoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkDirection } from "./checkDirection";
import { checkNumber } from "./checkNumber";

/**
 * Test the elements of a loose part at rest, each of which needs a size.
 *
 * @returns Its mass, kilograms: its density times its length, area or volume. A sheet that
 * states its flat shape counts by that one, and each of its panels by its own density.
 */
export function measureLoose(
  report: IReadingReport,
  segments: ReadingPath,
  part: Exclude<IAutoMovieRigLoose, IAutoMovieRigLooseJoints>,
): number {
  const { rest, density } = part;
  const count: number = rest.length / 3;
  if (part.type === "cord") {
    const least: number = part.closed ? 3 : 2;
    if (count < least)
      return refuse(["rest"], count, `${least} points at least`, `The cord has ${count} points.`, "Add points.");
    const pieces: readonly (readonly number[])[] = Array.from(
      { length: part.closed ? count : count - 1 },
      (_, point: number): readonly number[] => [point, (point + 1) % count],
    );
    if (part.flat !== undefined) checkSides(pieces, part.flat.out);
    return density *
      sum(pieces, "rest", (points: readonly number[]): number => V.distance(pointAt(points[0]!), pointAt(points[1]!)));
  }
  const [field, list, corners] = part.type === "sheet"
    ? ["triangles", part.triangles, 3] as const
    : ["tetrahedra", part.tetrahedra, 4] as const;
  if (list.length === 0 || list.length % corners !== 0)
    return refuse([field], list.length, `${corners} numbers for each element, and one element at least`, `The list has ${list.length} numbers.`, "State whole elements.");
  const elements: readonly (readonly number[])[] = Array.from(
    { length: list.length / corners },
    (_, element: number): readonly number[] =>
      Array.from(list.subarray(corners * element, corners * (element + 1))),
  );
  const beyond: number = list.findIndex(
    (point: number): boolean => point >= count,
  );
  if (beyond >= 0)
    return refuse([field, beyond], list[beyond]!, `A number below ${count}`, `The part has ${count} points.`, "Name a point of the part.");
  if (part.type === "volume")
    return density * sum(elements, field, (
      points: readonly number[],
    ): number => {
      const [a, b, c, d] = points.map(pointAt) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
      return Math.abs(V.dot(V.subtract(b, a), V.cross(V.subtract(c, a), V.subtract(d, a)))) / 6;
    });
  const { thread, flat } = part;
  if (flat !== undefined && flat.length !== 2 * list.length)
    return refuse(["flat"], flat.length, `${2 * list.length} numbers, x and y of three corners for each triangle`, `The list has ${flat.length} numbers.`, "State the three corners of each triangle.");
  if (thread !== undefined && thread.length !== list.length)
    refuse(["thread"], thread.length, `${list.length} numbers, one direction for each triangle`, `The list has ${thread.length} numbers.`, "State a direction for each triangle.");
  else if (thread !== undefined)
    elements.forEach((_, element: number): void => {
      const way: IAutoMovieVector3 = { x: thread[3 * element]!, y: thread[3 * element + 1]!, z: thread[3 * element + 2]! };
      if (
        checkDirection(report, [...segments, "thread", 3 * element], way, false) && flat !== undefined
      )
        checkNumber(report, [...segments, "thread", 3 * element + 2], way.z, { least: -UNIT_TOLERANCE, most: UNIT_TOLERANCE });
    });
  return density * sum(elements, flat === undefined ? field : "flat", (
    points: readonly number[],
    element: number,
  ): number => {
    const [a, b, c] = (flat === undefined ? points.map(pointAt) : [0, 1, 2].map((
      corner: number,
    ): IAutoMovieVector3 =>
      ({ x: flat[6 * element + 2 * corner]!, y: flat[6 * element + 2 * corner + 1]!, z: 0 }))) as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    return V.length(V.cross(V.subtract(b, a), V.subtract(c, a))) / 2;
  }, (element: number): number => (part.panels?.find(({ from, count: size }) => element >= from && element < from + size)?.density ?? density) / density);

  /** Test the direction out of the flat side of each piece of a cord. */
  function checkSides(
    pieces: readonly (readonly number[])[],
    out: Float64Array,
  ): void {
    if (out.length !== 3 * pieces.length) {
      refuse(
        ["flat", "out"],
        out.length,
        `${3 * pieces.length} numbers, one direction for each piece`,
        `The list has ${out.length} numbers.`,
        "State a direction for each piece.",
      );
      return;
    }
    pieces.forEach(([from, to], piece: number): void => {
      const way: IAutoMovieVector3 = { x: out[3 * piece]!, y: out[3 * piece + 1]!, z: out[3 * piece + 2]! };
      const along: IAutoMovieVector3 = V.subtract(pointAt(to!), pointAt(from!));
      if (
        checkDirection(report, [...segments, "flat", "out", 3 * piece], way, false) && V.length(V.cross(way, along)) <= UNIT_TOLERANCE * V.length(along)
      )
        refuse(["flat", "out", 3 * piece], piece, "A direction across the piece", `The direction of piece ${piece} lies along it, so it names no side.`, "State the direction out of its flat side.");
    });
  }

  function pointAt(point: number): IAutoMovieVector3 {
    return {
      x: rest[3 * point]!,
      y: rest[3 * point + 1]!,
      z: rest[3 * point + 2]!,
    };
  }

  /** Add up the sizes of all elements, each times its share, and refuse the first one without a size. */
  function sum(
    all: readonly (readonly number[])[],
    name: string,
    measure: (points: readonly number[], element: number) => number,
    share: (element: number) => number = (): number => 1,
  ): number {
    const sizes: readonly number[] = all.map(measure);
    const empty: number = sizes.findIndex(
      (size: number): boolean => (size > 0) === false,
    );
    if (empty >= 0)
      return refuse([name], empty, "Elements with a size", `Element ${empty} joins the points ${all[empty]!.join(", ")}, which span nothing.`, "Move one of its points, or remove it.");
    return sizes.reduce(
      (total: number, size: number, element: number): number => total + share(element) * size,
      0,
    );
  }

  function refuse(
    place: ReadingPath,
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): number {
    addFinding(report, {
      kind: "range",
      segments: [...segments, ...place],
      value,
      expected,
      reason,
      fix,
    });
    return 0;
  }
}
