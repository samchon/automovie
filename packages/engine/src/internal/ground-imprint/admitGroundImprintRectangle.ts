import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGroundImprintBounds } from "./IGroundImprintBounds";

/** Admit the rectangular case with resolved grid coordinates. */
export function admitGroundImprintRectangle(
  outline: readonly IAutoMovieVector3[],
  spacing: number,
): IGroundImprintBounds | null {
  if (outline.length !== 4) return null;
  const a = outline[0]!;
  const b = outline[1]!;
  const c = outline[2]!;
  const d = outline[3]!;
  // Opposite corners determine the other two in either winding.
  if (
    !(
      (b.x === a.x && b.z === c.z && d.x === c.x && d.z === a.z) ||
      (b.x === c.x && b.z === a.z && d.x === a.x && d.z === c.z)
    )
  )
    return null;
  const left: number = Math.min(a.x, c.x);
  const right: number = Math.max(a.x, c.x);
  const near: number = Math.min(a.z, c.z);
  const far: number = Math.max(a.z, c.z);
  const columnStart: number = Math.round(left / spacing);
  const columnEnd: number = Math.round(right / spacing);
  const rowStart: number = Math.round(near / spacing);
  const rowEnd: number = Math.round(far / spacing);
  if (
    !Number.isSafeInteger(columnStart) ||
    !Number.isSafeInteger(columnEnd) ||
    !Number.isSafeInteger(rowStart) ||
    !Number.isSafeInteger(rowEnd) ||
    columnEnd - columnStart < 2 ||
    rowEnd - rowStart < 2 ||
    columnStart * spacing !== left ||
    columnEnd * spacing !== right ||
    rowStart * spacing !== near ||
    rowEnd * spacing !== far
  )
    return null;
  return { left, right, near, far };
}
