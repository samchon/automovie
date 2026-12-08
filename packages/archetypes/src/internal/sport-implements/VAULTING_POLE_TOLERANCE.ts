/**
 * The longest link of the vaulting pole's chain, metres: Godot's even-length
 * tessellation halves a segment while it is longer than this (`Curve3D`'s
 * `tessellate_even_length`, `tolerance_length` 0.2; godotengine/godot
 * `scene/resources/curve.cpp`, `_bake_segment3d_even_length`, at
 * eabb9a63d4bc70cd87e50d6af152f841ea549972, MIT, "Copyright (c) 2014-present
 * Godot Engine contributors").
 */
export const VAULTING_POLE_TOLERANCE: number = 0.2;
