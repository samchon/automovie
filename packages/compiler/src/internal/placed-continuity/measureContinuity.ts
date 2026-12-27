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
    case "custody":
      if (input.holder === undefined) return unsupported(path);
      if (!input.allowed.includes(input.holder))
        violations.push(placementError(path, input.holder, "an allowed holder"));
      break;
    case "transform":
      if (!input.observation) return unsupported(path);
      if (
        input.observation.kind === "missing" ||
        !isInvertible(input.observation.transform)
      )
        violations.push(
          placementError(path, null, "a present and invertible transform"),
        );
      break;
    case "step": {
      if (input.boundary === "cut" || input.boundary === "discontinuity")
        return { success: true, value: { type: "excluded" } };
      if (
        input.boundary === "unavailable" ||
        !input.before ||
        !input.after ||
        !isInvertible(input.before.transform) ||
        !isInvertible(input.after.transform)
      )
        return unsupported(path);
      const before: IAutoMovieTransform = input.before.transform;
      const after: IAutoMovieTransform = input.after.transform;
      const distance: number = AutoMovieGeometryVector3.distance(
        before.translation,
        after.translation,
      );
      const angle: number = AutoMovieGeometryQuaternion.angleAfterNormalize(
        before.rotation,
        after.rotation,
      );
      if (input.maxDistance !== undefined && distance > input.maxDistance)
        violations.push(
          placementError(
            `${path}.distance`,
            distance,
            `at most ${input.maxDistance}`,
            distance - input.maxDistance,
          ),
        );
      if (input.maxAngle !== undefined && angle > input.maxAngle)
        violations.push(
          placementError(
            `${path}.angle`,
            angle,
            `at most ${input.maxAngle}`,
            angle - input.maxAngle,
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

/** Whether a transform has an attitude and flattens no axis. */
function isInvertible({ rotation, scale }: IAutoMovieTransform): boolean {
  return (
    AutoMovieGeometryMath.hypot(rotation.x, rotation.y, rotation.z, rotation.w) > 0 &&
    scale.x !== 0 &&
    scale.y !== 0 &&
    scale.z !== 0
  );
}
