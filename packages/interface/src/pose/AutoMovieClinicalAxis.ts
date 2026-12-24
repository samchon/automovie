/**
 * Clinical angle coordinate shared by joint poses and their rest-frame offsets.
 * Angle values are degrees;
 * AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis admits
 * values or null and maps null to no rig rotation on that axis.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export type AutoMovieClinicalAxis = "flexion" | "abduction" | "twist";
