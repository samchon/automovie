/**
 * Which rest distance a soft-body tether measures from its anchor: the straight
 * line (`euclidean`) or the shortest path along the lattice's structural and
 * shear edges (`geodesic`), which lets a cloth folded at rest unfold.
 */
export type AutoMovieSoftTetherDistance = "euclidean" | "geodesic";
