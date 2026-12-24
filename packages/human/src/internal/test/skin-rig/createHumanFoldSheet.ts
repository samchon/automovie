/**
 * A flat sheet of 31 by 11 vertices, 1 mm apart, that faces +Y, and the press of
 * its two halves against the gap between columns 15 and 16.
 */
export function createHumanFoldSheet(): {
  positions: number[];
  normals: number[];
  indices: number[];
  coincident: Int32Array;
  /**
   * Shifts that push one half into the gap by some millimetres and fade over ten
   * columns.
   */
  press: (side: 1 | -1, depth: number) => { indices: number[]; positions: number[]; normals: number[] };
} {
  const columns: number = 31;
  const rows: number = 11;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let r: number = 0; r < rows; ++r)
    for (let c: number = 0; c < columns; ++c) {
      positions.push(c / 1000, 0, r / 1000);
      if (r === 0 || c === 0) continue;
      const [a, b, d, e]: [number, number, number, number] = [
        (r - 1) * columns + c - 1, (r - 1) * columns + c, r * columns + c, r * columns + c - 1,
      ];
      indices.push(a, d, b, a, e, d);
    }
  const count: number = columns * rows;
  return {
    positions,
    normals: Array.from({ length: 3 * count }, (_: unknown, i: number): number => i % 3 === 1 ? 1 : 0),
    indices,
    coincident: Int32Array.from({ length: count }, (_: unknown, v: number): number => v),
    press: (side: 1 | -1, depth: number): ReturnType<ReturnType<typeof createHumanFoldSheet>["press"]> => {
      const moved: number[] = [];
      const shifts: number[] = [];
      for (let v: number = 0; v < count; ++v) {
        const away: number = side > 0 ? v % columns - 16 : 15 - v % columns;
        if (away < 0 || away >= 10) continue;
        moved.push(v);
        shifts.push(-side * depth * (1 - away / 10) / 1000, 0, 0);
      }
      return { indices: moved, positions: shifts, normals: shifts.map((): number => 0) };
    },
  };
}
