/**
 * Where a joint's axial rotation (`twist`) sits relative to flexion and
 * abduction, fixing their composition order.
 *
 * - `"proximal"`: twist happens before the swing, as at the atlantoaxial joint;
 * `q = qTwist · qAbduction · qFlexion`. - `"distal"`: twist happens in the
 * moved segment beyond the swing, as forearm pronation and supination; `q =
 * qAbduction · qFlexion · qTwist`.
 *
 * Omission keeps `"proximal"`. `AutoMovieGeometryHumanoidJointAxes` declares
 * `"distal"` for the upper and lower arms.
 */
export type AutoMovieJointTwistPlacement = "proximal" | "distal";
