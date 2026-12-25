import type { IBlockCholesky } from "./IBlockCholesky";
import type { IBlockCholeskyPattern } from "./IBlockCholeskyPattern";
import { factorBlockPanel } from "./factorBlockPanel";
import { orderBlockElimination } from "./orderBlockElimination";
import { subtractBlockProduct } from "./subtractBlockProduct";

/**
 * Prepare the Cholesky factorization `L L^T` of symmetric matrices of one block
 * pattern, such as the poses of successive keys joined to their neighbours and
 * to a few shared blocks.
 *
 * The elimination order, the fill, the storage and the list of block updates
 * are found here once. `factor` and `solve` allocate nothing.
 *
 * Each block column of `L` is one dense panel. A column takes its entries, then
 * the product of every earlier column joined to it, then factors its panel:
 * the left-looking supernodal factorization of `sarah-quinones/faer-rs@0ecd846`
 * (MIT, `faer/src/sparse/linalg/cholesky.rs:3133-3274`), with the caller's
 * blocks as supernodes.
 *
 * Rounding changes a pivot by at most about `(k + 1) u` times its diagonal entry
 * after `k` subtracted squares (Higham, Accuracy and Stability of Numerical
 * Algorithms, 2nd ed., section 10.1). A pivot below that has no certain sign
 * and refuses the matrix. Each entry is compared with its own diagonal, so the
 * decision does not depend on the scale of any variable.
 *
 * @reference [faer](https://github.com/sarah-quinones/faer-rs): the left-looking
 * supernodal factorization
 */
export function prepareBlockCholesky(
  pattern: IBlockCholeskyPattern,
): IBlockCholesky {
  const { sizes, pairs } = pattern;
  const count: number = sizes.length;

  // Blocks of the caller's matrix.
  const first: Int32Array = new Int32Array(count + 1);
  for (let b: number = 0; b < count; ++b) first[b + 1] = first[b]! + sizes[b]!;
  const total: number = first[count]!;
  const offsets: Int32Array = new Int32Array(count * count).fill(-1);
  for (let b: number = 0; b < count; ++b) offsets[b * count + b] = 0;
  for (const [a, b] of pairs)
    offsets[a > b ? a * count + b : b * count + a] = 0;
  let stored: number = 0;
  for (let column: number = 0; column < count; ++column)
    for (let row: number = column; row < count; ++row)
      if (offsets[row * count + column] === 0) {
        offsets[row * count + column] = stored;
        stored += sizes[row]! * sizes[column]!;
      }

  // Panels of the factor, in elimination order.
  const steps = orderBlockElimination(pattern);
  const blocks: Int32Array = new Int32Array(count);
  const size: Int32Array = new Int32Array(count);
  const rows: Int32Array = new Int32Array(count);
  const start: Int32Array = new Int32Array(count + 1);
  const panel: Int32Array = new Int32Array(count + 1);
  const joined: number[][] = steps.map(() => []);
  for (let p: number = 0; p < count; ++p) {
    const { block, below } = steps[p]!;
    blocks[p] = block;
    size[p] = sizes[block]!;
    rows[p] = size[p]!;
    for (const later of below) {
      rows[p]! += sizes[steps[later]!.block]!;
      joined[later]!.push(p);
    }
    start[p + 1] = start[p]! + size[p]!;
    panel[p + 1] = panel[p]! + rows[p]! * size[p]!;
  }

  // Entries, updates and rows of each panel, as flat lists of integers.
  const loads: number[] = [];
  const updates: number[] = [];
  const spans: number[] = [];
  const loadsOf: Int32Array = new Int32Array(count + 1);
  const updatesOf: Int32Array = new Int32Array(count + 1);
  const spansOf: Int32Array = new Int32Array(count + 1);
  const rounding: Float64Array = new Float64Array(total);
  const rowOf: Int32Array = new Int32Array(count);
  for (let p: number = 0; p < count; ++p) {
    const { block, below } = steps[p]!;
    let row: number = size[p]!;
    rowOf[p] = 0;
    for (const later of below) {
      const other: number = blocks[later]!;
      const to: number = panel[p]! + row * size[p]!;
      const source: number =
        offsets[
          other > block ? other * count + block : block * count + other
        ]!;
      // Kind 0 clears a block of pure fill, 1 copies and 2 transposes.
      loads.push(
        source === -1 ? 0 : other > block ? 1 : 2,
        source,
        to,
        size[later]!,
      );
      // Rows that follow each other in the solution make one span.
      const last: number = spans.length;
      if (
        last > spansOf[p]! &&
        spans[last - 2]! + spans[last - 1]! === start[later]
      )
        spans[last - 1]! += size[later]!;
      else spans.push(start[later]!, size[later]!);
      rowOf[later] = row;
      row += size[later]!;
    }
    loadsOf[p + 1] = loads.length;
    spansOf[p + 1] = spans.length;

    let squares: number = 0;
    for (const earlier of joined[p]!) {
      const pitch: number = size[earlier]!;
      const reached: number[] = steps[earlier]!.below;
      let source: number = pitch;
      let at: number = 0;
      for (; reached[at] !== p; ++at) source += size[reached[at]!]!;
      const right: number = panel[earlier]! + source * pitch;
      while (at < reached.length) {
        const left: number = panel[earlier]! + source * pitch;
        const to: number = rowOf[reached[at]!]!;
        const lower: number = reached[at] === p ? 1 : 0;
        let height: number = 0;
        do {
          height += size[reached[at]!]!;
          ++at;
        } while (
          at < reached.length &&
          rowOf[reached[at]!] === to + height
        );
        updates.push(
          panel[p]! + to * size[p]!,
          left,
          right,
          pitch,
          height,
          lower,
        );
        source += height;
      }
      squares += pitch;
    }
    updatesOf[p + 1] = updates.length;
    for (let j: number = 0; j < size[p]!; ++j)
      rounding[start[p]! + j] = (squares + j + 1) * Number.EPSILON;
  }
  const load: Int32Array = Int32Array.from(loads);
  const update: Int32Array = Int32Array.from(updates);
  const span: Int32Array = Int32Array.from(spans);

  const values: Float64Array = new Float64Array(stored);
  const factored: Float64Array = new Float64Array(panel[count]!);
  const inverse: Float64Array = new Float64Array(total);
  const floor: Float64Array = new Float64Array(total);
  const work: Float64Array = new Float64Array(total);

  /** Put the matrix entries of panel `p` and its damping in place. */
  const fill = (p: number, damping: Float64Array): void => {
    const s: number = size[p]!;
    const block: number = blocks[p]!;
    const from: number = offsets[block * count + block]!;
    const at: number = panel[p]!;
    for (let i: number = 0; i < s; ++i) {
      const row: number = i * s;
      for (let j: number = 0; j < i; ++j)
        factored[at + row + j] = values[from + row + j]!;
      const diagonal: number =
        values[from + row + i]! + damping[first[block]! + i]!;
      factored[at + row + i] = diagonal;
      floor[start[p]! + i] = rounding[start[p]! + i]! * diagonal;
    }
    for (let l: number = loadsOf[p]!; l < loadsOf[p + 1]!; l += 4) {
      const kind: number = load[l]!;
      const source: number = load[l + 1]!;
      const to: number = load[l + 2]!;
      const height: number = load[l + 3]!;
      const entries: number = height * s;
      if (kind === 0) factored.fill(0, to, to + entries);
      else if (kind === 1)
        for (let i: number = 0; i < entries; ++i)
          factored[to + i] = values[source + i]!;
      else
        for (let i: number = 0; i < height; ++i)
          for (let j: number = 0; j < s; ++j)
            factored[to + i * s + j] = values[source + j * height + i]!;
    }
  };

  return {
    values,
    offset: (row: number, column: number): number =>
      offsets[row * count + column]!,
    factor: (damping: Float64Array): number => {
      for (let p: number = 0; p < count; ++p) {
        fill(p, damping);
        for (let u: number = updatesOf[p]!; u < updatesOf[p + 1]!; u += 6)
          subtractBlockProduct(
            factored,
            update[u]!,
            size[p]!,
            update[u + 1]!,
            update[u + 2]!,
            update[u + 3]!,
            update[u + 3]!,
            update[u + 4]!,
            size[p]!,
            update[u + 5] === 1,
          );
        if (
          !factorBlockPanel(
            factored,
            panel[p]!,
            rows[p]!,
            size[p]!,
            floor,
            inverse,
            start[p]!,
          )
        )
          return blocks[p]!;
      }
      return -1;
    },
    solve: (rhs: Float64Array, out: Float64Array): void => {
      for (let p: number = 0; p < count; ++p) {
        const from: number = first[blocks[p]!]!;
        const to: number = start[p]!;
        for (let i: number = 0; i < size[p]!; ++i)
          work[to + i] = rhs[from + i]!;
      }
      for (let p: number = 0; p < count; ++p) {
        const s: number = size[p]!;
        const at: number = start[p]!;
        let entry: number = panel[p]!;
        for (let i: number = 0; i < s; ++i, entry += s) {
          let sum: number = work[at + i]!;
          for (let j: number = 0; j < i; ++j)
            sum -= factored[entry + j]! * work[at + j]!;
          work[at + i] = sum * inverse[at + i]!;
        }
        for (let l: number = spansOf[p]!; l < spansOf[p + 1]!; l += 2) {
          const end: number = span[l]! + span[l + 1]!;
          for (let row: number = span[l]!; row < end; ++row, entry += s) {
            let sum: number = work[row]!;
            for (let j: number = 0; j < s; ++j)
              sum -= factored[entry + j]! * work[at + j]!;
            work[row] = sum;
          }
        }
      }
      for (let p: number = count - 1; p >= 0; --p) {
        const s: number = size[p]!;
        const at: number = start[p]!;
        let entry: number = panel[p]! + s * s;
        for (let l: number = spansOf[p]!; l < spansOf[p + 1]!; l += 2) {
          const end: number = span[l]! + span[l + 1]!;
          for (let row: number = span[l]!; row < end; ++row, entry += s) {
            const known: number = work[row]!;
            for (let j: number = 0; j < s; ++j)
              work[at + j]! -= factored[entry + j]! * known;
          }
        }
        entry = panel[p]! + s * s;
        for (let i: number = s - 1; i >= 0; --i) {
          entry -= s;
          const known: number = work[at + i]! * inverse[at + i]!;
          work[at + i] = known;
          for (let j: number = 0; j < i; ++j)
            work[at + j]! -= factored[entry + j]! * known;
        }
      }
      for (let p: number = 0; p < count; ++p) {
        const to: number = first[blocks[p]!]!;
        const from: number = start[p]!;
        for (let i: number = 0; i < size[p]!; ++i)
          out[to + i] = work[from + i]!;
      }
    },
  };
}
