import type { IAutoMovieHumanPreparedSkinJaw } from "@automovie/interface";

import { humanJawCircleDistance } from "../humanJawCircleDistance";

/**
 * Validate untrusted persisted archive JSON payloads for jaw measurements.
 *
 * JSON numeric tokens can overflow to Infinity or violate domain bounds even
 * in a correctly hashed local archive.
 */
export function admitStoredHumanJaw(jaw: IAutoMovieHumanPreparedSkinJaw): void {
  if (jaw?.type !== "chord" && jaw?.type !== "central-edge-ruler-v2")
    throw new Error("Unsupported prepared jaw measurement protocol");
  // Validates untrusted persisted archive JSON numbers for domain bounds and JSON overflow.
  if (
    jaw.reach <= 0 ||
    jaw.reach === Infinity ||
    jaw.protrusion < 0 ||
    jaw.protrusion === Infinity ||
    jaw.lateral < 0 ||
    jaw.lateral === Infinity
  )
    throw new Error("Invalid jaw measurement distances");
  if (jaw.type === "chord") return;
  // Validates untrusted persisted archive JSON fields and numeric bounds.
  if (
    typeof jaw.observation !== "string" ||
    jaw.observation.trim().length === 0 ||
    (jaw.source !== "measured" && jaw.source !== "estimated") ||
    jaw.maximum < 5 ||
    jaw.maximum > 90 ||
    jaw.neutral < 0 ||
    jaw.neutral >= jaw.maximum ||
    jaw.left < 0 ||
    jaw.left > 25 ||
    jaw.right < 0 ||
    jaw.right > 25 ||
    (jaw.left === 0) !== (jaw.right === 0) ||
    Math.max(jaw.left, jaw.right) !== jaw.lateral ||
    jaw.travel <= 0 ||
    jaw.travel === Infinity ||
    Math.abs(jaw.phase) >= Math.PI ||
    jaw.minimumDistance < 0 ||
    jaw.minimumDistance === Infinity ||
    jaw.diameter <= 0 ||
    jaw.diameter === Infinity ||
    jaw.flexionLimit <= 0 ||
    jaw.flexionLimit >= 180
  )
    throw new Error("Invalid registered jaw measurement");
  const angle: number = jaw.flexionLimit * (Math.PI / 180);
  // Both endpoint lengths are independently derived from the same rotation.
  // Account for binary64 roundoff in the projected radii, atan2 and half-angle.
  const precision: number = 128 *
    Number.EPSILON *
    Math.max(jaw.reach, jaw.diameter, jaw.maximum);
  if (
    angle <= jaw.phase ||
    angle - jaw.phase > Math.PI ||
    Math.abs(humanJawCircleDistance(jaw, 0) - jaw.neutral) > precision ||
    Math.abs(humanJawCircleDistance(jaw, angle) - jaw.maximum) > precision ||
    Math.abs(2 * jaw.reach * Math.sin(angle / 2) - jaw.travel) > precision
  )
    throw new Error("Inconsistent registered jaw measurement endpoints");
}
