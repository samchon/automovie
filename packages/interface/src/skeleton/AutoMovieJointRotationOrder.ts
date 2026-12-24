/**
 * An explicit clinical rotation order for one bone-local joint basis.
 *
 * Flexion turns about the proximal axis, abduction about the floating axis, and
 * twist about the moved bone's distal axis, following the ISB hip joint
 * coordinate recommendation (https://www.isbweb.org/standards/hip.pdf).
 * Directions, handedness and units come from the rig's basis and angle
 * contract.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export type AutoMovieJointRotationOrder = "flexion-abduction-twist";
