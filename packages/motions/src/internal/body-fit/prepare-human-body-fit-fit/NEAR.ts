/**
 * A collider or a pair farther than this beyond contact is left out of a
 * step's rows, metres: trajopt's contact distance, the largest safety
 * distance plus 0.04 m (`problem_description.cpp` line 549 at commit
 * 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause; Schulman et al.
 * 2014, section IV-A, `d_check > d_safe`), these rows' safety distance being
 * contact itself.
 */
export const NEAR: number = 0.04;
