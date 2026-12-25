import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * The stock organ: a unit blade folded along its midrib, base at `y` -0.5 and
 * tip at 0.5, its edges one unit of `z` above the midrib on the upper face. Each
 * half is flat and keeps its own normal.
 */
export const PLANTING_BLADE: IAutoMovieMesh = (() => {
  const x: number = -2 / Math.sqrt(5);
  const z: number = 1 / Math.sqrt(5);
  const right: number[] = [x, 0, z];
  const left: number[] = [-x, 0, z];
  return {
    positions: [
      0, -0.5, 0, 0.5, -0.5, 1, 0.5, 0.5, 1, 0, 0.5, 0,
      -0.5, -0.5, 1, 0, -0.5, 0, 0, 0.5, 0, -0.5, 0.5, 1,
    ],
    normals: [...right, ...right, ...right, ...right, ...left, ...left, ...left, ...left],
    uvs: [0.5, 0, 1, 0, 1, 1, 0.5, 1, 0, 0, 0.5, 0, 0.5, 1, 0, 1],
    indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7],
    skin: null,
  };
})();
