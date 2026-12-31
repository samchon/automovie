import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigLoose,
  IAutoMovieRigLooseJoints,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Test the elements of a loose part at rest, each of which needs a size.
 *
 * @returns Its mass, kilograms: its density times its length, area or volume. A sheet that
 * states its flat shape counts by that one, and each of its panels by its own density.
 */
export function measureLoose(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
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
      sum(pieces, "rest", (points: readonly number[]): number => AutoMovieGeometryVector3.distance(pointAt(points[0]!), pointAt(points[1]!)));
  }
  const [field, list, corners] = part.type === "sheet"
    ? ["triangles", part.triangles, 3] as const
    : ["tetrahedra", part.tetrahedra, 4] as const;
  if (list.length === 0 || list.length % corners !== 0)
    return refuse([field], list.length, `${corners} numbers for each element, and one element at least`, `The list has ${list.length} numbers.`, "State whole elements.");
  const elementCount: number = list.length / corners;
  const beyond: number = list.findIndex(
    (point: number): boolean => point >= count,
  );
  if (beyond >= 0)
    return refuse([field, beyond], list[beyond]!, `A number below ${count}`, `The part has ${count} points.`, "Name a point of the part.");
  if (part.type === "volume")
    return density * sumIndexed(elementCount, corners, list, field, (
      element: number,
    ): number => {
      const base: number = 4 * element;
      const a: IAutoMovieVector3 = pointAt(list[base]!);
      const b: IAutoMovieVector3 = pointAt(list[base + 1]!);
      const c: IAutoMovieVector3 = pointAt(list[base + 2]!);
      const d: IAutoMovieVector3 = pointAt(list[base + 3]!);
      return Math.abs(AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(c, a), AutoMovieGeometryVector3.subtract(d, a)))) / 6;
    });
  const { thread, flat } = part;
  if (flat !== undefined && flat.length !== 2 * list.length)
    return refuse(["flat"], flat.length, `${2 * list.length} numbers, x and y of three corners for each triangle`, `The list has ${flat.length} numbers.`, "State the three corners of each triangle.");
  if (thread !== undefined && thread.length !== list.length)
    refuse(["thread"], thread.length, `${list.length} numbers, one direction for each triangle`, `The list has ${thread.length} numbers.`, "State a direction for each triangle.");
  else if (thread !== undefined)
    for (let element: number = 0; element < elementCount; ++element) {
      const way: IAutoMovieVector3 = { x: thread[3 * element]!, y: thread[3 * element + 1]!, z: thread[3 * element + 2]! };
      if (
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "thread", 3 * element], way, false) && flat !== undefined
      )
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "thread", 3 * element + 2], way.z, { least: -AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE, most: AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE });
    }
  let shares: Float64Array | null = null;
  if (part.panels !== undefined && part.panels.length > 0) {
    shares = new Float64Array(elementCount).fill(1);
    for (let p: number = 0; p < part.panels.length; ++p) {
      const panel = part.panels[p]!;
      const from: number = panel.from;
      const panelDensity: number | undefined = panel.density;
      if (panelDensity === undefined) continue;
      const ratio: number = panelDensity / density;
      const end: number = Math.min(elementCount, from + panel.count);
      for (let t: number = Math.max(0, from); t < end; ++t)
        shares[t] = ratio;
    }
  }
  return density * sumIndexed(elementCount, corners, list, flat === undefined ? field : "flat", (
    element: number,
  ): number => {
    let a: IAutoMovieVector3;
    let b: IAutoMovieVector3;
    let c: IAutoMovieVector3;
    if (flat === undefined) {
      const base: number = 3 * element;
      a = pointAt(list[base]!);
      b = pointAt(list[base + 1]!);
      c = pointAt(list[base + 2]!);
    } else {
      const base: number = 6 * element;
      a = { x: flat[base]!, y: flat[base + 1]!, z: 0 };
      b = { x: flat[base + 2]!, y: flat[base + 3]!, z: 0 };
      c = { x: flat[base + 4]!, y: flat[base + 5]!, z: 0 };
    }
    return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(b, a), AutoMovieGeometryVector3.subtract(c, a))) / 2;
  }, shares);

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
      const along: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(pointAt(to!), pointAt(from!));
      if (
        AutoMovieGeometryRigReadingOperations.checkDirection(report, [...segments, "flat", "out", 3 * piece], way, false) && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(way, along)) <= AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE * AutoMovieGeometryVector3.length(along)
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

  /** Add up sizes of indexed elements directly from `list` without per-element array allocation. */
  function sumIndexed(
    totalElements: number,
    stride: number,
    elements: Uint32Array,
    name: string,
    measure: (element: number) => number,
    shares: Float64Array | null = null,
  ): number {
    let total: number = 0;
    for (let element: number = 0; element < totalElements; ++element) {
      const size: number = measure(element);
      if ((size > 0) === false) {
        const joined: string = Array.from(
          elements.subarray(stride * element, stride * (element + 1)),
        ).join(", ");
        return refuse(
          [name],
          element,
          "Elements with a size",
          `Element ${element} joins the points ${joined}, which span nothing.`,
          "Move one of its points, or remove it.",
        );
      }
      total += shares === null ? size : shares[element]! * size;
    }
    return total;
  }

  function refuse(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): number {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
