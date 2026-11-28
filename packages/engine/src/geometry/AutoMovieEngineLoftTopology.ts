/**
 * Index connectivity shared by lofted ring meshes: the zipper that stitches two
 * closed rings of different vertex counts and the fan that caps one ring. It
 * writes only vertex indices, so the caller keeps its own positions, units,
 * normals and seams.
 */
export namespace AutoMovieEngineLoftTopology {
  /**
   * Append the triangles that stitch a lower ring to an upper ring, walking
   * both in ascending phase. Phases are radians, reduced to `[0, 2pi)`, and
   * each ring starts at its least phase; on equal next phases the lower ring
   * advances first. Each triangle is wound lower, upper, then the next vertex
   * of the ring that advanced.
   */
  export function zipper(
    indices: number[],
    lower: readonly number[],
    lowerPhases: readonly number[],
    upper: readonly number[],
    upperPhases: readonly number[],
  ): void {
    const lowerRing: IRingVertex[] = ascending(lower, lowerPhases);
    const upperRing: IRingVertex[] = ascending(upper, upperPhases);
    const lowerCount: number = lowerRing.length;
    const upperCount: number = upperRing.length;

    // Sentinels one period later close the cycle without index arithmetic.
    const firstLower: IRingVertex = lowerRing[0]!;
    const firstUpper: IRingVertex = upperRing[0]!;
    lowerRing.push({
      index: firstLower.index,
      phase: firstLower.phase + FULL_TURN,
    });
    upperRing.push({
      index: firstUpper.index,
      phase: firstUpper.phase + FULL_TURN,
    });

    let lowerIndex: number = 0;
    let upperIndex: number = 0;
    while (lowerIndex < lowerCount || upperIndex < upperCount) {
      if (
        upperIndex >= upperCount ||
        (lowerIndex < lowerCount &&
          lowerRing[lowerIndex + 1]!.phase <= upperRing[upperIndex + 1]!.phase)
      ) {
        indices.push(
          lowerRing[lowerIndex]!.index,
          upperRing[upperIndex]!.index,
          lowerRing[lowerIndex + 1]!.index,
        );
        lowerIndex++;
      } else {
        indices.push(
          lowerRing[lowerIndex]!.index,
          upperRing[upperIndex]!.index,
          upperRing[upperIndex + 1]!.index,
        );
        upperIndex++;
      }
    }
  }

  /**
   * Append the fan that closes one ring at an apex vertex. A top cap winds
   * apex, next, current; a bottom cap winds apex, current, next, so both face
   * away from the loft.
   */
  export function cap(
    indices: number[],
    ring: readonly number[],
    apex: number,
    top: boolean,
  ): void {
    for (let i: number = 0; i < ring.length; i++) {
      const current: number = ring[i]!;
      const next: number = ring[(i + 1) % ring.length]!;
      if (top) indices.push(apex, next, current);
      else indices.push(apex, current, next);
    }
  }
}

/*
 * One ring vertex with its phase unwrapped through one ascending period.
 */
interface IRingVertex {
  index: number;
  phase: number;
}

/*
 * Ring vertices rotated to start at the least phase in `[0, 2pi)`, then
 * unwrapped so the sequence increases through one period. The reduction and
 * the strict comparison match both former copies, so the index layout is
 * unchanged.
 */
function ascending(
  ring: readonly number[],
  phases: readonly number[],
): IRingVertex[] {
  const reduced: number[] = phases.map(
    (phase: number): number =>
      phase - FULL_TURN * Math.floor(phase / FULL_TURN),
  );
  const start: number = reduced.reduce(
    (best: number, phase: number, i: number): number =>
      phase < reduced[best]! ? i : best,
    0,
  );
  const out: IRingVertex[] = [];
  for (let k: number = 0; k < ring.length; k++) {
    const i: number = (start + k) % ring.length;
    const phase: number = reduced[i]!;
    out.push({
      index: ring[i]!,
      phase: phase < reduced[start]! ? phase + FULL_TURN : phase,
    });
  }
  return out;
}

/*
 * One full turn in radians, written as both former copies wrote it.
 */
const FULL_TURN: number = 2 * Math.PI;
