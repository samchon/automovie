import {
  AutoMovieGeometryMath,
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieVector3,
  IAutoMovieCompilerHarmonicRelease as Swing,
} from "@automovie/interface";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";

export const harmonicRelease: Swing["harmonicRelease"] = (input) => {
  const { hips, pivot, drop, floorOffset, landingRotation, settle } = input;
  const errors: IAutoMovieConstraintError[] = [];
  const collector: AutoMovieGeometryViolationCollector = new AutoMovieGeometryViolationCollector();
  collector.unitQuaternion(
    "landingRotation",
    landingRotation,
    "landing orientation",
  );
  const rotationCheck = collector.toValidation();
  if (!rotationCheck.success) {
    for (const error of rotationCheck.errors)
      errors.push({ ...error, cause: "invalidInput" });
  }
  if (settle < 0)
    errors.push(
      rangeError(
        "settle",
        "settle >= 0",
        "Supply nonnegative settling seconds.",
        "Set settle to a nonnegative duration in seconds.",
        settle,
        "invalidInput",
        { kind: "range", minimum: 0, maximum: null, unit: "s" },
      ),
    );
  if (pivot.z !== hips.z)
    errors.push(
      rangeError(
        "pivot.z",
        `pivot.z === ${hips.z}`,
        "Place the pivot in the hips' XY plane.",
        "Align pivot.z with hips.z.",
        pivot.z,
        "invalidInput",
        { kind: "range", minimum: hips.z, maximum: hips.z, unit: "m" },
      ),
    );
  if (pivot.y <= hips.y)
    errors.push(
      rangeError(
        "pivot.y",
        `pivot.y > ${hips.y}`,
        "Place the pivot strictly above the hips.",
        "Raise pivot.y above hips.y.",
        pivot.y,
        "invalidInput",
        { kind: "range", minimum: hips.y, maximum: null, unit: "m" },
      ),
    );
  if (drop < 0)
    errors.push(
      rangeError(
        "drop",
        "drop >= 0",
        "Supply a nonnegative fall distance after release.",
        "Set drop to a nonnegative distance in metres.",
        drop,
        "invalidInput",
        { kind: "range", minimum: 0, maximum: null, unit: "m" },
      ),
    );
  if (errors.length > 0) return { success: false, errors, value: null };

  const ahead: number = pivot.x - hips.x;
  const above: number = pivot.y - hips.y;
  const length: number = Math.hypot(ahead, above);
  // Detect this operation's own overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(ahead) ||
    AutoMovieGeometryMath.overflowsBinary64(above) ||
    AutoMovieGeometryMath.overflowsBinary64(length) ||
    length <= 0
  )
    return {
      success: false,
      errors: [
        rangeError(
          "pivot",
          "representable swing geometry",
          "The pivot offset exceeds the representable binary64 range.",
          "Reduce the pivot offset magnitude so the swing radius stays representable.",
          pivot,
          "nonfinite",
        ),
      ],
      value: null,
    };

  const { distance, below, release, air } = Balance.harmonicRelease(
    ahead,
    above,
    drop,
  );
  // The flight ends at the hip. Invert its rotated local offset to
  // locate the root, then shift the root along the world floor normal.
  const offset: IAutoMovieVector3 = Q.rotateVector(landingRotation, hips);
  const landing: IAutoMovieVector3 = {
    x: pivot.x + distance - offset.x,
    y: pivot.y - below - offset.y + floorOffset,
    z: pivot.z - offset.z,
  };
  const seconds: number = release + air + settle;
  // Detect this operation's own overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(landing.x) ||
    AutoMovieGeometryMath.overflowsBinary64(landing.y) ||
    AutoMovieGeometryMath.overflowsBinary64(landing.z) ||
    AutoMovieGeometryMath.overflowsBinary64(release) ||
    AutoMovieGeometryMath.overflowsBinary64(air) ||
    AutoMovieGeometryMath.overflowsBinary64(seconds)
  )
    return {
      success: false,
      errors: [
        rangeError(
          "$result",
          "representable landing and elapsed seconds",
          "The computed landing or elapsed time overflowed binary64.",
          "Reduce the swing offset, drop, floorOffset or settle duration.",
          { landing, seconds },
          "nonfinite",
        ),
      ],
      value: null,
    };
  return { success: true, value: { landing, release, air, seconds } };
};

function rangeError(
  path: string,
  expected: string,
  reason: string,
  fix: string,
  value: unknown,
  cause: "invalidInput" | "nonfinite",
  feasible?: IAutoMovieConstraintError["feasible"],
): IAutoMovieConstraintError {
  return {
    domain: "constraint",
    kind: "range",
    severity: "error",
    path,
    expected,
    reason,
    fix,
    value,
    cause,
    termination: cause,
    ...(feasible !== undefined ? { feasible } : {}),
  };
}
