/**
 * Clinical angle coordinate shared by joint poses and their rest-frame offsets.
 * Angle values are degrees;
 * AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis admits
 * values or null and maps null to no rig rotation on that axis.
 */
export type AutoMovieClinicalAxis = "flexion" | "abduction" | "twist";
