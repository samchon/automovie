import type { ISparseLdl } from "./ISparseLdl";
import type { ISparseLdlPart } from "./ISparseLdlPart";

/**
 * Separate the blocks of a factor that no entry couples, so that a load which is
 * zero on a block can leave its sweeps out.
 *
 * The first entry below the diagonal of a column is its parent in the elimination
 * tree, and each tree is one connected part of the matrix. A block keeps the
 * relative order of its rows, so every sweep over it takes the steps it takes
 * within the whole factor.
 *
 * @returns Null where the whole matrix is one block.
 * @reference Davis 2005, "Algorithm 849: a concise sparse Cholesky factorization
 *   package": the elimination tree
 */
export function splitSparseLdl(factor: ISparseLdl): ISparseLdlPart[] | null {
  const { order, starts, rows, values, inverses }: ISparseLdl = factor;
  const n: number = order.length;
  const block: Int32Array = new Int32Array(n);
  let blocks: number = 0;
  // A parent stands after its child, so it is labelled first.
  for (let i: number = n - 1; i >= 0; --i)
    block[i] = starts[i]! < starts[i + 1]! ? block[rows[starts[i]!]!]! : blocks++;
  if (blocks <= 1) return null;

  const sizes: Int32Array = new Int32Array(blocks);
  const entries: Int32Array = new Int32Array(blocks);
  const local: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; ++i) {
    const at: number = block[i]!;
    local[i] = sizes[at]!++;
    entries[at]! += starts[i + 1]! - starts[i]!;
  }
  const parts: ISparseLdlPart[] = Array.from(
    sizes,
    (size: number, at: number): ISparseLdlPart => ({
      members: new Int32Array(size),
      factor: {
        order: Int32Array.from({ length: size }, (_, k: number): number => k),
        starts: new Int32Array(size + 1),
        rows: new Int32Array(entries[at]!),
        values: new Float64Array(entries[at]!),
        inverses: new Float64Array(size),
      },
    }),
  );
  for (let i: number = 0; i < n; ++i) {
    const { members, factor: own }: ISparseLdlPart = parts[block[i]!]!;
    const at: number = local[i]!;
    members[at] = order[i]!;
    own.inverses[at] = inverses[i]!;
    let write: number = own.starts[at]!;
    for (let p: number = starts[i]!; p < starts[i + 1]!; ++p, ++write) {
      own.rows[write] = local[rows[p]!]!;
      own.values[write] = values[p]!;
    }
    own.starts[at + 1] = write;
  }
  return parts;
}
