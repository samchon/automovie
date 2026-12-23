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
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export type AutoMovieJointTwistPlacement = "proximal" | "distal";
