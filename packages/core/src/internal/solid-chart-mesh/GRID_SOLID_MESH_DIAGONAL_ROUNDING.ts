/*
 * Relative difference under which a face's two diagonal families count as
 * equally long, and its undecided cells keep the first corner. Summing some
 * thousands of lengths carries a relative rounding near 1e-13, so 1e-9 stands
 * four decades above the noise and far under any difference a face's shape
 * makes; `test_construction_determinism` realizes one assembly at two sizes and
 * requires the same cells.
 */
export const GRID_SOLID_MESH_DIAGONAL_ROUNDING: number = 1e-9;
