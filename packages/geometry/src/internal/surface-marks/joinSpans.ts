import type { ISizedSpan } from "./ISizedSpan";
import type { ISpan } from "./ISpan";
import type { IThinWidth } from "./IThinWidth";

interface IKeeptBox {
  readonly l0: number;
  readonly l1: number;
  readonly l2: number;
  readonly m0: number;
  readonly m1: number;
  readonly m2: number;
  readonly size: number;
  readonly thin: readonly IThinWidth[];
}

/**
 * Give one box for all that lie within an edge of it, so that a solid that rests counts once. Each box is
 * an edge larger on every side, so it covers those that it stands for. Thin widths count as one only where they
 * lean alike and lie within their own finer edge.
 */
export function joinSpans(
  boxes: readonly {
    readonly span: ISpan;
    readonly size: number;
    readonly thin?: readonly IThinWidth[];
  }[],
): readonly ISizedSpan[] {
  const kept: IKeeptBox[] = [];
  // Bucket kept boxes by exact `size` and 3D floor(least / size) cell so `|a - b| <= size` only checks 3x3x3 cells.
  const bucketsBySize: Map<number, Map<string, IKeeptBox[]>> = new Map();
  for (let i: number = 0; i < boxes.length; ++i) {
    const box = boxes[i]!;
    const size: number = box.size;
    if (!(size > 0)) continue;
    const thin: readonly IThinWidth[] = box.thin ?? [];
    const least: readonly number[] = box.span.least;
    const most: readonly number[] = box.span.most;
    const l0: number = least[0]!;
    const l1: number = least[1]!;
    const l2: number = least[2]!;
    const m0: number = most[0]!;
    const m1: number = most[1]!;
    const m2: number = most[2]!;
    const cx: number = Math.floor(l0 / size);
    const cy: number = Math.floor(l1 / size);
    const cz: number = Math.floor(l2 / size);

    let cells: Map<string, IKeeptBox[]> | undefined = bucketsBySize.get(size);
    let known: boolean = false;
    if (cells !== undefined) {
      for (let dx: number = -1; dx <= 1 && !known; ++dx) {
        for (let dy: number = -1; dy <= 1 && !known; ++dy) {
          for (let dz: number = -1; dz <= 1 && !known; ++dz) {
            const bucket: IKeeptBox[] | undefined = cells.get(
              `${cx + dx},${cy + dy},${cz + dz}`,
            );
            if (bucket === undefined) continue;
            for (let b: number = 0; b < bucket.length; ++b) {
              const other: IKeeptBox = bucket[b]!;
              if (
                Math.abs(other.l0 - l0) <= size &&
                Math.abs(other.l1 - l1) <= size &&
                Math.abs(other.l2 - l2) <= size &&
                Math.abs(other.m0 - m0) <= size &&
                Math.abs(other.m1 - m1) <= size &&
                Math.abs(other.m2 - m2) <= size &&
                areAlike(other.thin, thin)
              ) {
                known = true;
                break;
              }
            }
          }
        }
      }
    } else {
      cells = new Map();
      bucketsBySize.set(size, cells);
    }
    if (!known) {
      const entry: IKeeptBox = { l0, l1, l2, m0, m1, m2, size, thin };
      kept.push(entry);
      const cellKey: string = `${cx},${cy},${cz}`;
      const bucket: IKeeptBox[] | undefined = cells.get(cellKey);
      if (bucket !== undefined) bucket.push(entry);
      else cells.set(cellKey, [entry]);
    }
  }
  const out: ISizedSpan[] = new Array<ISizedSpan>(kept.length);
  for (let i: number = 0; i < kept.length; ++i) {
    const k: IKeeptBox = kept[i]!;
    out[i] = {
      least: [k.l0 - k.size, k.l1 - k.size, k.l2 - k.size],
      most: [k.m0 + k.size, k.m1 + k.size, k.m2 + k.size],
      size: k.size,
      thin: k.thin,
    };
  }
  return out;
}

function areAlike(those: readonly IThinWidth[], these: readonly IThinWidth[]): boolean {
  return those === these || (those.length === these.length && those.every((a, i) => {
    const b: IThinWidth = these[i]!;
    return a.round === b.round && a.half === b.half && a.size === b.size && a.reach === b.reach &&
      a.along.x === b.along.x && a.along.y === b.along.y && a.along.z === b.along.z &&
      Math.abs(a.middle.x - b.middle.x) <= a.size &&
      Math.abs(a.middle.y - b.middle.y) <= a.size &&
      Math.abs(a.middle.z - b.middle.z) <= a.size;
  }));
}
