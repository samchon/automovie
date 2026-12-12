/**
 * Prepare one sparse reconstruction per model. The order of active rows sets
 * the numbering of the compact system. All three coordinates use the same
 * operator. The caller supplies the source indices for gathering and scattering.
 */
export function prepareSkinPoisson(
  active: Int32Array,
  starts: Int32Array,
  degree: Int32Array,
  neighbors: Int32Array,
  weights: Float64Array,
  diagonal: Float64Array,
): () => (
  rhs: Float64Array,
  solution: Float64Array,
  singleCycle?: boolean,
) => void {
  /**
   * A screened cotangent operator and its piecewise constant Galerkin hierarchy.
   * See docs/sources/posed-surface-strain.md in Human for the energy and PyAMG
   * references. The diagonal includes the screened area and boundary edges.
   */
  interface ILevel {
    start: Int32Array;
    neighbor: Int32Array;
    weight: Float64Array;
    diagonal: Float64Array;
  }

  interface IWorkspace {
    rhs: Float64Array;
    x: Float64Array;
    apply(): void;
  }

  type Solve = (
    rhs: Float64Array,
    solution: Float64Array,
    singleCycle?: boolean,
  ) => void;
  const n: number = active.length;
  const row: Int32Array = new Int32Array(diagonal.length).fill(-1);
  for (let i: number = 0; i < n; ++i) row[active[i]!] = i;
  const start: Int32Array = new Int32Array(n + 1);
  const diag: Float64Array = new Float64Array(n);
  for (let i: number = 0; i < n; ++i) {
    const v: number = active[i]!;
    diag[i] = diagonal[v]!;
    const stop: number = 2 * starts[v]! + degree[v]!;
    let end: number = start[i]!;
    for (let k: number = 2 * starts[v]!; k < stop; ++k)
      if (row[neighbors[k]!]! >= 0) ++end;
    start[i + 1] = end;
  }
  const neighbor: Int32Array = new Int32Array(start[n]!);
  const weight: Float64Array = new Float64Array(start[n]!);
  for (let i: number = 0; i < n; ++i) {
    const v: number = active[i]!;
    const stop: number = 2 * starts[v]! + degree[v]!;
    let at: number = start[i]!;
    for (let k: number = 2 * starts[v]!; k < stop; ++k) {
      const j: number = row[neighbors[k]!]!;
      if (j < 0) continue;
      neighbor[at] = j;
      weight[at++] = weights[k]!;
    }
  }
  const fine: ILevel = { start, neighbor, weight, diagonal: diag };
  const workspace: () => IWorkspace = prepareLevel(fine);
  return (): Solve => {
    const cycle: IWorkspace = workspace();
    const direction: Float64Array = new Float64Array(3 * n);
    const product: Float64Array = new Float64Array(3 * n);
    return (
      rhs: Float64Array,
      solution: Float64Array,
      singleCycle: boolean = false,
    ): void => {
      const residual: Float64Array = cycle.rhs;
      const correction: Float64Array = cycle.x;
      let norm: number = 0;
      for (let i: number = 0; i < n; ++i)
        for (let d: number = 0; d < 3; ++d) {
          const value: number = rhs[3 * active[i]! + d]!;
          residual[3 * i + d] = value;
          norm += value * value;
        }
      if (!norm) return;
      if (singleCycle) {
        cycle.apply();
        for (let i: number = 0; i < n; ++i)
          for (let d: number = 0; d < 3; ++d) {
            const k: number = 3 * active[i]! + d;
            solution[k] = solution[k]! + correction[3 * i + d]!;
          }
        return;
      }
      let previous: number = 0;
      for (let pass: number = 0; pass < 16; ++pass) {
        cycle.apply();
        let projection: number = 0;
        for (let k: number = 0; k < residual.length; ++k)
          projection += residual[k]! * correction[k]!;
        const beta: number = previous === 0 ? 0 : projection / previous;
        previous = projection;
        for (let k: number = 0; k < direction.length; ++k)
          direction[k] = correction[k]! + beta * direction[k]!;
        let energy: number = 0;
        for (let i: number = 0; i < n; ++i) {
          const a: number = 3 * i;
          let x: number = diag[i]! * direction[a]!;
          let y: number = diag[i]! * direction[a + 1]!;
          let z: number = diag[i]! * direction[a + 2]!;
          for (let k: number = start[i]!; k < start[i + 1]!; ++k) {
            const b: number = 3 * neighbor[k]!;
            const w: number = weight[k]!;
            x -= w * direction[b]!;
            y -= w * direction[b + 1]!;
            z -= w * direction[b + 2]!;
          }
          product[a] = x;
          product[a + 1] = y;
          product[a + 2] = z;
          energy +=
            x * direction[a]! + y * direction[a + 1]! + z * direction[a + 2]!;
        }
        if (energy === 0) break;
        const alpha: number = projection / energy;
        let error: number = 0;
        for (let i: number = 0; i < n; ++i)
          for (let d: number = 0; d < 3; ++d) {
            const k: number = 3 * i + d;
            const a: number = 3 * active[i]! + d;
            solution[a] = solution[a]! + alpha * direction[k]!;
            const value: number = residual[k]! - alpha * product[k]!;
            residual[k] = value;
            error += value * value;
          }
        if (error <= norm * 1e-6) break;
      }
    };
  };

  /** Collect strongly coupled rows in pairs, then assemble Pᵀ K P. */
  function prepareLevel(matrix: ILevel): () => IWorkspace {
    const { start, neighbor, weight, diagonal }: ILevel = matrix;
    const size: number = diagonal.length;
    const group: Int32Array = new Int32Array(size).fill(-1);
    const reciprocal: Float64Array = diagonal.map(
      (value: number): number => 1 / value,
    );
    let count: number = 0;
    for (let i: number = 0; i < size; ++i) {
      if (group[i] !== -1) continue;
      let strongest: number = 0;
      let match: number = -1;
      for (let k: number = start[i]!; k < start[i + 1]!; ++k) {
        const j: number = neighbor[k]!;
        if (group[j] !== -1) continue;
        const strength: number =
          weight[k]! / Math.sqrt(diagonal[i]! * diagonal[j]!);
        if (strength > strongest) {
          strongest = strength;
          match = j;
        }
      }
      if (match >= 0) group[match] = count;
      group[i] = count++;
    }
    const coarse: (() => IWorkspace) | undefined =
      count === size
        ? undefined
        : prepareLevel(aggregate(matrix, group, count));
    return (): IWorkspace => {
      const child: IWorkspace | undefined = coarse?.();
      const x: Float64Array = new Float64Array(3 * size);
      const rhs: Float64Array = new Float64Array(3 * size);
      return { x, rhs, apply };

      function apply(): void {
        x.fill(0);
        sweep(false);
        if (child !== undefined) {
          child.rhs.fill(0);
          sweep(false, child.rhs);
          child.apply();
          for (let i: number = 0; i < size; ++i) {
            const a: number = 3 * i;
            const b: number = 3 * group[i]!;
            x[a] = x[a]! + child.x[b]!;
            x[a + 1] = x[a + 1]! + child.x[b + 1]!;
            x[a + 2] = x[a + 2]! + child.x[b + 2]!;
          }
        }
        sweep(true);
      }

      /** Either relax a row in place or restrict its residual to the next grid. */
      function sweep(reverse: boolean, residual?: Float64Array): void {
        for (let index: number = 0; index < size; ++index) {
          const i: number = reverse ? size - 1 - index : index;
          const a: number = 3 * i;
          let u: number = rhs[a]!;
          let v: number = rhs[a + 1]!;
          let w: number = rhs[a + 2]!;
          for (let k: number = start[i]!; k < start[i + 1]!; ++k) {
            const b: number = 3 * neighbor[k]!;
            const g: number = weight[k]!;
            u += g * x[b]!;
            v += g * x[b + 1]!;
            w += g * x[b + 2]!;
          }
          if (residual !== undefined) {
            const b: number = 3 * group[i]!;
            residual[b] = residual[b]! + u - diagonal[i]! * x[a]!;
            residual[b + 1] = residual[b + 1]! + v - diagonal[i]! * x[a + 1]!;
            residual[b + 2] = residual[b + 2]! + w - diagonal[i]! * x[a + 2]!;
          } else {
            x[a] = u * reciprocal[i]!;
            x[a + 1] = v * reciprocal[i]!;
            x[a + 2] = w * reciprocal[i]!;
          }
        }
      }
    };
  }

  /** Sum each fine entry into its row and column groups, cancelling internal edges. */
  function aggregate(matrix: ILevel, group: Int32Array, count: number): ILevel {
    const start: Int32Array = new Int32Array(count + 1);
    const diagonal: Float64Array = new Float64Array(count);
    for (let i: number = 0; i < group.length; ++i) {
      const a: number = group[i]!;
      start[a + 1] = start[a + 1]! + matrix.start[i + 1]! - matrix.start[i]!;
      diagonal[a] = diagonal[a]! + matrix.diagonal[i]!;
    }
    for (let i: number = 0; i < count; ++i)
      start[i + 1] = start[i + 1]! + start[i]!;
    const end: Int32Array = start.slice();
    const neighbor: Int32Array = new Int32Array(start[count]!);
    const weight: Float64Array = new Float64Array(start[count]!);
    for (let i: number = 0; i < group.length; ++i) {
      const a: number = group[i]!;
      for (let k: number = matrix.start[i]!; k < matrix.start[i + 1]!; ++k) {
        const b: number = group[matrix.neighbor[k]!]!;
        const value: number = matrix.weight[k]!;
        if (a === b) {
          diagonal[a] = diagonal[a]! - value;
          continue;
        }
        let j: number = start[a]!;
        while (j < end[a]! && neighbor[j] !== b) ++j;
        if (j === end[a]) {
          neighbor[j] = b;
          end[a] = j + 1;
        }
        weight[j] = weight[j]! + value;
      }
    }
    let write: number = 0;
    for (let i: number = 0; i < count; ++i) {
      let read: number = start[i]!;
      start[i] = write;
      while (read < end[i]!) {
        weight[write] = weight[read]!;
        neighbor[write++] = neighbor[read++]!;
      }
    }
    start[count] = write;
    return {
      start,
      diagonal,
      neighbor: neighbor.slice(0, write),
      weight: weight.slice(0, write),
    };
  }
}
