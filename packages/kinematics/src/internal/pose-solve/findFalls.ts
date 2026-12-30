import { AutoMovieGeometryMath } from "@automovie/geometry";

import { listFree } from "./listFree";

/**
 * Find the ways that no row holds and along which a quadratic form falls enough.
 *
 * The part of the form that falls does not depend on how its directions are chosen or on the
 * order of the unknowns. Multiplied with a preference it gives one way that goes to the preferred
 * side of every direction at once. A weaker preference counts only for what the stronger ones do not tell
 * apart. What none of them does is left over, and its elimination by the greatest diagonal gives one more way
 * for each unknown that leads.
 *
 * @param held Rows that keep their value, none of them zero.
 * @param matrix The symmetric form.
 * @param prefers Preferences, the strongest first. Each has the side to which each unknown prefers to go, 0 without one.
 * @param rounding Part of the greatest value below which another one counts as rounding.
 * @param counts Whether a fall by so much is enough.
 * @reference [Higham 1990](https://eprints.maths.manchester.ac.uk/1193): Cholesky factorization with complete pivoting.
 */
export function findFalls(
  held: readonly Float64Array[],
  matrix: readonly Float64Array[],
  prefers: readonly Float64Array[],
  rounding: number,
  counts: (fall: number) => boolean,
): IFalls {
  const none: IFalls = { preferred: null, others: [] };
  const size: number = matrix.length;
  const active: number[] = [];
  for (let u: number = 0; u < size; ++u) {
    const row = matrix[u]!;
    for (let c: number = 0; c < size; ++c) {
      if (row[c] !== 0) {
        active.push(u);
        break;
      }
    }
  }
  if (active.length === 0) return none;
  let basis: readonly (readonly number[])[];
  let reduced: number[][];
  if (held.length === 0) {
    // Without constraints the active coordinate axes are already orthonormal.
    basis = active.map((axis) => matrix.map((_, index) => Number(axis === index)));
    reduced = active.map((row) => active.map((column) => matrix[row]![column]!));
  } else {
    const free = listFree(held, size, rounding);
    if (free.length === 0) return none;
    basis = free;
    if (free.length > active.length) {
      // A free direction that vanishes on every active coordinate has no
      // curvature. Work on the image directly to avoid squaring its condition number.
      const { leftColumns, singularValues } = AutoMovieGeometryMath.decomposeSingularMatrix(
        free.map((column) => active.map((axis) => column[axis]!)),
        { maxEntries: free.length * active.length, maxSweeps: 64 },
      );
      basis = leftColumns
        .filter((_, index) => singularValues[index]! > rounding * singularValues[0]!)
        .map((weights) => matrix.map((_, axis) => free.reduce(
          (sum, column, index) => sum + column[axis]! * weights[index]!,
          0,
        )));
      if (basis.length === 0) return none;
    }
    const images = basis.map((column) => active.map((row) => active.reduce(
      (sum, axis) => sum + matrix[row]![axis]! * column[axis]!,
      0,
    )));
    reduced = basis.map((column) => images.map((image) => active.reduce(
      (sum, axis, index) => sum + column[axis]! * image[index]!,
      0,
    )));
  }
  // Shifted by a bound of its own values, the form has singular values that are those plus the shift.
  const shift: number = reduced.reduce(
    (most: number, row): number =>
      Math.max(
        most,
        row.reduce((sum: number, one: number): number => sum + Math.abs(one), 0),
      ),
    0,
  );
  if (shift === 0) return none;
  const { singularValues, rightColumns } = AutoMovieGeometryMath.decomposeSingularMatrix(
    reduced.map((row, index) =>
      row.map((one, other) => one + (index === other ? shift : 0)),
    ),
    { maxEntries: basis.length * basis.length, maxSweeps: 64 },
  );
  const falling: Float64Array[] = Array.from(
    { length: size },
    () => new Float64Array(size),
  );
  let left: number = 0;
  singularValues.forEach((value: number, index: number): void => {
    const fall: number = shift - value;
    if (fall <= rounding * shift || !counts(fall)) return;
    ++left;
    const direction: readonly number[] = matrix.map((_, unknown) =>
      basis.reduce(
        (sum: number, column, place: number): number => sum + column[unknown]! * rightColumns[index]![place]!,
        0,
      ),
    );
    falling.forEach((row, unknown) =>
      row.forEach((one, other) => {
        row[other] = one + fall * direction[unknown]! * direction[other]!;
      }),
    );
  });
  if (left === 0) return none;
  /** Take one way out of what falls, where `share` is what the form gives for the way that made it. */
  const takeOut = (way: Float64Array, share: number): void => {
    --left;
    falling.forEach((row, unknown) =>
      row.forEach((one, other) => {
        row[other] = one - (way[unknown]! * way[other]!) / share;
      }),
    );
  };
  /** Count a way in its greatest share. */
  const scaled = (way: Float64Array): Float64Array => {
    const greatest: number = way.reduce(
      (most: number, one: number): number => Math.max(most, Math.abs(one)),
      0,
    );
    return way.map((one) => one / greatest);
  };

  const greatest: number = falling.reduce(
    (most: number, row, unknown: number): number =>
      Math.max(most, row[unknown]!),
    0,
  );
  let preferred: Float64Array | null = null;
  for (const side of prefers) {
    const toward: Float64Array = Float64Array.from(falling, (row) =>
      row.reduce(
        (sum: number, one: number, unknown: number): number => sum + one * side[unknown]!,
        0,
      ),
    );
    if (
      left === 0 ||
      !toward.some((one) => Math.abs(one) > rounding * greatest)
    )
      continue;
    takeOut(
      toward,
      toward.reduce(
        (sum: number, one: number, unknown: number): number => sum + one * side[unknown]!,
        0,
      ),
    );
    const stronger: Float64Array | null = preferred;
    const way: Float64Array = scaled(toward);
    preferred =
      stronger === null ? way : scaled(way.map((one, unknown) => one + stronger[unknown]!));
  }

  const others: IFalls.ILed[] = [];
  while (left > 0) {
    const lead: number = falling.reduce(
      (best: number, row, unknown: number): number => (row[unknown]! > falling[best]![best]!
        ? unknown
        : best),
      0,
    );
    const way: Float64Array = Float64Array.from(falling[lead]!);
    const share: number = way[lead]!;
    if (share <= rounding * greatest) break;
    takeOut(way, share);
    others.push({ lead, way: way.map((one) => one / share) });
  }
  return { preferred, others };
}

/** Ways along which a form falls. */
interface IFalls {
  /** To the preferred side of all directions, its greatest share 1, or `null` where none is preferred. */
  readonly preferred: Float64Array | null;

  /** What no preference tells apart. */
  readonly others: readonly IFalls.ILed[];
}
namespace IFalls {
  /** One way and the unknown that leads it. */
  export interface ILed {
    /** The unknown with the greatest share, the first one on a tie. */
    readonly lead: number;

    /** Share of each unknown, 1 for the one that leads. */
    readonly way: Float64Array;
  }
}
