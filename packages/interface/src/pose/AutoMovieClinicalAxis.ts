/**
 * Clinical angle coordinate shared by joint poses and their rest-frame offsets.
 * Angle values are degrees;
 * AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis admits
 * values or null and maps null to no rig rotation on that axis.
 *
 * They label the three turns of a skeleton's joint, about axes that the joint declares.
 * A rig names its coordinates itself.
 */
export type AutoMovieClinicalAxis = "flexion" | "abduction" | "twist";
