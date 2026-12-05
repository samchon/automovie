import type { IAutoMovieSolidZip } from "@automovie/interface";

/**
 * The two closed vertex sequences a trimmed face meets its trim along, joined
 * by one band of triangles: the edge of a face's kept grid cells nearest a trim
 * loop, and the loop's own vertices (the rail points the blend shares).
 *
 * Callers provide compatible aligned cyclic parameters, usually normalized
 * arclength from the mesh's boundary readers. The zipper orients/rotates each
 * sequence and greedily advances one boundary by comparing the two candidate
 * parameter gaps. With valid disjoint boundary sequences this consumes every
 * boundary edge once and adds no vertices. Simple individual cycles alone do
 * not prove the resulting world triangles are noncrossing, nondegenerate or
 * globally optimal.
 */
export namespace AutoMovieEngineSolidZip {
  /**
   * The band of triangles between two closed sequences.
   *
   * @param a One sequence, at least three vertices.
   * @param b The other, at least three vertices.
   * @returns Triangles as index triples, all of one turning sense in the
   *   parameter plane; the caller turns them outward.
   */
  export function band(
    a: IAutoMovieSolidZip.ISequence,
    b: IAutoMovieSolidZip.ISequence,
  ): [number, number, number][] {
    const x: IAutoMovieSolidZip.ISequence = increasing(a);
    const y: IAutoMovieSolidZip.ISequence = increasing(b);
    const n: number = x.vertices.length;
    const m: number = y.vertices.length;

    // Both from a common start: y begins at its first vertex past x's start.
    const out: [number, number, number][] = [];
    let i: number = 0;
    let j: number = 0;
    /** Read x's unwrapped angle at index `k`. */
    function ax(k: number): number {
      return x.angles[k % n]! + Math.floor(k / n) * TWO_PI;
    }
    /** Read y's unwrapped angle at index `k`. */
    function ay(k: number): number {
      return y.angles[k % m]! + Math.floor(k / m) * TWO_PI;
    }
    while (i < n || j < m) {
      const advanceX: boolean =
        j >= m || (i < n && ax(i + 1) - ay(j) <= ay(j + 1) - ax(i));
      if (advanceX) {
        out.push([
          x.vertices[i % n]!,
          x.vertices[(i + 1) % n]!,
          y.vertices[j % m]!,
        ]);
        i++;
      } else {
        out.push([
          x.vertices[i % n]!,
          y.vertices[(j + 1) % m]!,
          y.vertices[j % m]!,
        ]);
        j++;
      }
    }
    return out;
  }

  /**
   * A sequence reordered to increase in its parameter from its least value, the
   * parameters unwrapped onto one increasing turn from it.
   *
   * @param s The sequence, in either turning sense.
   * @returns The reordered copy.
   */
  export function increasing(
    s: IAutoMovieSolidZip.ISequence,
  ): IAutoMovieSolidZip.ISequence {
    const n: number = s.vertices.length;

    // The turning sense from the summed wrapped steps.
    let turn: number = 0;
    for (let k: number = 0; k < n; k++)
      turn += wrap(s.angles[(k + 1) % n]! - s.angles[k]!);
    const order: number[] = Array.from(
      { length: n },
      (_: unknown, k: number): number => (turn >= 0 ? k : n - 1 - k),
    );

    // Start at the least parameter reduced to one turn.
    let start: number = 0;
    for (let k: number = 1; k < n; k++)
      if (reduce(s.angles[order[k]!]!) < reduce(s.angles[order[start]!]!))
        start = k;
    const vertices: number[] = [];
    const angles: number[] = [];
    let previous: number = reduce(s.angles[order[start]!]!);
    for (let k: number = 0; k < n; k++) {
      const at: number = order[(start + k) % n]!;
      const value: number =
        k === 0 ? previous : previous + positive(s.angles[at]! - previous);
      vertices.push(s.vertices[at]!);
      angles.push(value);
      previous = value;
    }
    return { vertices, angles };
  }
}

/** A whole turn. */
const TWO_PI: number = 2 * Math.PI;

/** Reduce an angle step to `[-pi, pi)`. */
function wrap(t: number): number {
  return t - TWO_PI * Math.round(t / TWO_PI);
}

/** Reduce an angle to `[0, 2 pi)`. */
function reduce(t: number): number {
  const r: number = t % TWO_PI;
  return r < 0 ? r + TWO_PI : r;
}

/** Reduce an angle step to `[0, 2 pi)`. */
function positive(t: number): number {
  return reduce(t);
}
