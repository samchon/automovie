import type { IAutoMovieSurfaceCoordinate } from "@automovie/interface";

import type { IFacePoint } from "./IFacePoint";

/** Lay out a quad band between two sweep resolutions. */
export function layoutSurfaceTransition(
  start: number,
  end: number,
  rows: number,
): Array<
  [
    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
    Pick<IAutoMovieSurfaceCoordinate, "s" | "t">,
  ]
> {
  for (const n of [start, end, rows])
    if (!Number.isSafeInteger(n) || n < 1)
      throw new Error(`transition counts must be positive integers, not ${n}`);
  const fine: number = Math.max(start, end);
  const coarse: number = Math.min(start, end);
  if ((fine - coarse) % 2 !== 0)
    throw new Error(
      `transition counts ${start} and ${end} must differ by an even number`,
    );
  if (fine > 2 * coarse)
    throw new Error(
      `transition count ${fine} is more than twice ${coarse}; chain two bands`,
    );
  const quads: Array<[IFacePoint, IFacePoint, IFacePoint, IFacePoint]> = [];
  const middle: number = Math.floor(rows / 2);
  // the plain rows: start count before the middle row, end count after it
  for (let r: number = 0; r < rows; ++r) {
    if (r === middle) continue;
    const n: number = r < middle ? start : end;
    for (let i: number = 0; i < n; ++i)
      quads.push([
        { s: i / n, t: r / rows },
        { s: (i + 1) / n, t: r / rows },
        { s: (i + 1) / n, t: (r + 1) / rows },
        { s: i / n, t: (r + 1) / rows },
      ]);
  }
  const blocks: number = (fine - coarse) / 2;
  const items: number = coarse - blocks;
  // items that are blocks: each block's centre, rounded toward the row's middle
  const holds: Set<number> = new Set();
  for (let i: number = 0; i < blocks; ++i) {
    const centre: number = ((i + 0.5) * items) / blocks;
    holds.add(
      centre < items / 2
        ? Math.floor(centre)
        : centre > items / 2
          ? Math.ceil(centre) - 1
          : Math.floor(centre),
    );
  }
  // in canonical orientation the fine ring is at the row's bottom; a band that grows is the mirror across the row
  const flip: boolean = start < end;
  function at(s: number, tau: number): IFacePoint {
    return {
      s,
      t: (middle + (flip ? 1 - tau : tau)) / rows,
    };
  }
  function push(q: [IFacePoint, IFacePoint, IFacePoint, IFacePoint]): void {
    quads.push(flip ? [q[3], q[2], q[1], q[0]] : q);
  }
  let f: number = 0;
  let c: number = 0;
  for (let item: number = 0; item < items; ++item) {
    if (!holds.has(item)) {
      push([
        at(f / fine, 0),
        at((f + 1) / fine, 0),
        at((c + 1) / coarse, 1),
        at(c / coarse, 1),
      ]);
      f += 1;
      c += 1;
      continue;
    }
    const b: IFacePoint[] = [0, 1, 2, 3, 4].map((k: number): IFacePoint =>
      at((f + k) / fine, 0),
    );
    const t: IFacePoint[] = [0, 1, 2].map((k: number): IFacePoint =>
      at((c + k) / coarse, 1),
    );
    function half(k: number, top: number): IFacePoint {
      return at(((f + k) / fine + (c + top) / coarse) / 2, 0.5);
    }
    const i1: IFacePoint = half(1, 0.5);
    const m: IFacePoint = half(2, 1);
    const i2: IFacePoint = half(3, 1.5);
    push([b[0]!, b[1]!, i1, t[0]!]);
    push([b[1]!, b[2]!, m, i1]);
    push([b[2]!, b[3]!, i2, m]);
    push([b[3]!, b[4]!, t[2]!, i2]);
    push([i1, m, t[1]!, t[0]!]);
    push([m, i2, t[2]!, t[1]!]);
    f += 4;
    c += 2;
  }
  if (f !== fine || c !== coarse)
    throw new Error(
      `transition blocks cover ${f} of ${fine} fine and ${c} of ${coarse} coarse columns`,
    );
  return quads;
}
