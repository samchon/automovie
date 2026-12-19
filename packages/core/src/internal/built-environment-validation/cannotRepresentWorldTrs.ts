import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { ANGULAR } from "../model-compiler/shapes/ANGULAR";

/*
 * Whether a world matrix carries more than a position, rotation, and scale.
 *
 * Its basis is a rotation times a scale exactly when its columns stand at right
 * angles. `gp_GTrsf::SetForm` of OCCT `e9852726`
 * (`src/FoundationClasses/TKMath/gp/gp_GTrsf.cxx`) takes a matrix scaled to
 * unit size for a similarity while no entry of `M^T M - I` exceeds
 * `Precision::Angular`; with a scale of its own for each column, the entries
 * left are the cosines between the unit columns, and `Precision.hxx` takes two
 * unit vectors for perpendicular while `|D1.D2| < Precision::Angular()`. A
 * column of zero length stands at right angles to every other.
 */
export function cannotRepresentWorldTrs(world: number[]): boolean {
  // Composing finite local scales can overflow binary64.
  if (world.some(overflowsBinary64)) return true;
  const columns: readonly (readonly number[])[] = [0, 1, 2].map(
    (column: number): readonly number[] => world.slice(column * 4, column * 4 + 3),
  );
  const lengths: readonly number[] = columns.map(
    ([x, y, z]: readonly number[]): number => Math.hypot(x!, y!, z!),
  );
  // Detects this function's own overflow of finite entries.
  if (lengths.some((length: number): boolean => length === Infinity)) return true;
  for (let one: number = 0; one < 3; ++one)
    for (let other: number = one + 1; other < 3; ++other) {
      const a: readonly number[] = columns[one]!;
      const b: readonly number[] = columns[other]!;
      const dot: number = a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
      // Detects this function's own overflow of finite entries.
      if (Math.abs(dot) === Infinity) return true;
      if (lengths[one] === 0 || lengths[other] === 0) continue;
      if (Math.abs(dot) / lengths[one]! / lengths[other]! >= ANGULAR) return true;
    }
  return false;
}
