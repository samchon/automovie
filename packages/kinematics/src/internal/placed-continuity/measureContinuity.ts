import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMoviePlacedContinuity,
  IAutoMovieTransform,
} from "@automovie/interface";

import { placementError } from "./placementError";

/**
 * Compare what was observed of a placed thing with what has to hold: who holds it, that it
 * stands somewhere, or how far it goes in one step.
 *
 * A cut or a stated break excludes a step. What nobody observed is refused as unsupported and
 * never counts as kept.
 */
export function measureContinuity(
  input: IAutoMoviePlacedContinuity.IProps,
): IAutoMoviePlacedContinuity.IResult {
  const { path } = input;
  const violations: IAutoMovieConstraintError[] = [];
  switch (input.kind) {
    case "custody": {
      const { holder } = input;
      if (holder === undefined) return unsupported(path);
      if (!input.allowed.includes(holder))
        violations.push(placementError(path, holder, "an allowed holder"));
      break;
    }
    case "transform": {
      const { observation } = input;
      if (!observation) return unsupported(path);
      if (
        observation.kind === "missing" ||
        !isInvertible(observation.transform)
      )
        violations.push(
          placementError(path, null, "a present and invertible transform"),
        );
      break;
    }
    case "step": {
      const { boundary } = input;
      if (boundary === "cut" || boundary === "discontinuity")
        return { success: true, value: { type: "excluded" } };
      if (boundary === "unavailable") return unsupported(path);
      const before: IAutoMovieTransform | undefined = input.before?.transform;
      if (!before || !isInvertible(before)) return unsupported(path);
      const after: IAutoMovieTransform | undefined = input.after?.transform;
      if (!after || !isInvertible(after)) return unsupported(path);
      const distance: number = AutoMovieGeometryVector3.distance(
        before.translation,
        after.translation,
      );
      const angle: number = AutoMovieGeometryQuaternion.angleAfterNormalize(
        before.rotation,
        after.rotation,
      );
      const { maxDistance, maxAngle } = input;
      if (maxDistance !== undefined && !within(distance, maxDistance))
        violations.push(
          placementError(
            `${path}.distance`,
            distance,
            `at most ${maxDistance}`,
            distance - maxDistance,
          ),
        );
      if (maxAngle !== undefined && !within(angle, maxAngle))
        violations.push(
          placementError(
            `${path}.angle`,
            angle,
            `at most ${maxAngle}`,
            angle - maxAngle,
          ),
        );
      return {
        success: true,
        value: { type: "checked", violations, motion: { distance, angle } },
      };
    }
  }
  return { success: true, value: { type: "checked", violations } };
}

function unsupported(path: string): IAutoMoviePlacedContinuity.IResult {
  return {
    success: false,
    value: { type: "unsupported" },
    errors: [placementError(path, null, "an observable continuity relation")],
  };
}

/** A finite displacement can overflow on subtraction, even with an unbounded limit. */
function within(value: number, limit: number): boolean {
  return value >= 0 && value < Infinity && value <= limit;
}

/** A placement needs a finite position, a normalizable attitude and three nonzero axes. */
function isInvertible({ translation, rotation, scale }: IAutoMovieTransform): boolean {
  const norm: number = AutoMovieGeometryMath.hypot(rotation.x, rotation.y, rotation.z, rotation.w);
  return (
    Math.abs(translation.x) < Infinity &&
    Math.abs(translation.y) < Infinity &&
    Math.abs(translation.z) < Infinity &&
    Math.abs(rotation.x) < Infinity &&
    Math.abs(rotation.y) < Infinity &&
    Math.abs(rotation.z) < Infinity &&
    Math.abs(rotation.w) < Infinity &&
    norm > 0 && norm < Infinity &&
    scale.x !== 0 && Math.abs(scale.x) < Infinity &&
    scale.y !== 0 && Math.abs(scale.y) < Infinity &&
    scale.z !== 0 && Math.abs(scale.z) < Infinity
  );
}
