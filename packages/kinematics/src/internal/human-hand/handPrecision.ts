import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

export function handPrecision(
  row: Pick<Reader.IAction, "defaults">,
): IAutoMovieResult<IPrecision, IAutoMovieCompilerFinding, null> {
  let metres: number | undefined;
  let degrees: number | undefined;
  for (const { key, source, value, unit } of row.defaults) {
    if (key !== "contact.point" && key !== "contact.turn") continue;
    if (
      source.type === "provisional" ||
      !(source.type === "cited" ? source.citation : source.formula).trim()
    )
      return motionFailure("motion.hand", "service", key, "a sourced contact tolerance",
        "The contact precision has no measurement or derivation.", [key]);
    const point: boolean = key === "contact.point";
    if (unit === (point ? "m" : "degrees") && typeof value === "number" &&
        value >= 0 && (point || value <= 180)) {
      // Valid contact precision tolerance.
    } else return motionFailure("motion.hand", "range", key, "a distance in metres or an angle in degrees",
      "The contact tolerance has the wrong unit or magnitude.", [key]);
    const previous: number | undefined = point ? metres : degrees;
    if (previous !== undefined && previous !== value)
      return motionFailure("motion.hand", "conflict", key, "one tolerance per quantity",
        "The contact has incompatible limits.", [key]);
    if (point) metres = value;
    else degrees = value;
  }
  if (metres === undefined) return motionFailure("motion.hand", "reference", "contact.point",
    "the sourced point tolerance in metres", "The finger target has no admitted position error.", ["contact.point"]);
  // IAutoMovieMotionHumanDefault.Key defines contact.turn in terms of the
  // engine's clinical range tolerance. Convert that degree limit once.
  return {
    success: true,
    value: { metres, radians: (degrees ?? Rom.ROM_TOLERANCE) * Q.DEG2RAD },
  };
}

interface IPrecision {
  readonly metres: number;
  readonly radians: number;
}
