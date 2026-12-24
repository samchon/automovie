/**
 * An explicit clinical rotation order for one bone-local joint basis.
 *
 * Flexion turns about the proximal axis, abduction about the floating axis, and
 * twist about the moved bone's distal axis, following the ISB hip joint
 * coordinate recommendation (https://www.isbweb.org/standards/hip.pdf).
 * Directions, handedness and units come from the rig's basis and angle
 * contract.
 */
export type AutoMovieJointRotationOrder = "flexion-abduction-twist";
