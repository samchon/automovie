import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieVector3,
} from "@automovie/interface";

const length = AutoMovieGeometryVector3.length;

/** Aim vectors must define a direction before they can drive a frame. */
export function aimVectorFinding(
  label: "aimAxis" | "upAxis" | "worldUp",
  path: string,
  value: IAutoMovieVector3,
): IAutoMovieConstraintError | null {
  if (length(value) !== 0) return null;
  return {
    domain: "constraint",
    kind: "range",
    severity: "error",
    path,
    value,
    expected: "A non-zero direction vector",
    reason: `world driver aim ${label} must be non-zero`,
    fix: `Supply a non-zero vector for ${label}`,
  };
}
