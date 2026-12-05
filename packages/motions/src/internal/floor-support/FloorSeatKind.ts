/*
 * The legs of a body seated on the floor with them folded: crossed in front of
 * it (tailor sitting), or both folded to its right with the knees to its left
 * and a hand on the floor at its left (side sitting).
 *
 * A folded leg is not a set of joint angles here but a place for its ankle on
 * the floor and a point its knee bends toward, which the leg solve meets inside
 * the hip's range: the thigh spreads by turning out as it flexes. Places are in
 * the pelvis's own frame on the floor, from the point under the middle of the
 * hip joints, in thigh lengths (`CROSSED`, `SIDE`, all provisional: no measured
 * foot placement of floor sitting was read; Hemmerich et al. 2006, J Orthop Res
 * 24:770, measure the knee of cross-legged sitting near 130 to 150 degrees of
 * flexion, which these places give a leg of equal thigh and shank).
 */

/**
 * A folded sitting.
 */
export type FloorSeatKind = "crossed" | "side";
