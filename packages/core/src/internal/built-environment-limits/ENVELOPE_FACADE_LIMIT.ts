/*
 * The sine of forty-five degrees. A face whose normal rises no more than this is
 * a facade, as `projection.glsl` of Terrain3D `ea9067b` (MIT, Copyright (c)
 * 2023-2026 Cory Petkovsek, Roope Palmroos, and Contributors) projects every
 * face with `i_normal.y <= 0.7071067811865475` as a wall.
 */
export const ENVELOPE_FACADE_LIMIT: number = Math.SQRT1_2;
