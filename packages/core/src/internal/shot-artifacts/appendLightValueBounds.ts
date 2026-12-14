import type {
  AutoMovieLightProperty,
  IAutoMovieConstraintViolation,
  IAutoMovieLightChannelProperty,
  IAutoMovieTrack,
} from "@automovie/interface";

import { animatedLightProperties } from "../animation-channels/animatedLightProperties";
import { validateRange } from "../validation-diagnostics/validateRange";
import { appendCubicLightValueBounds } from "./appendCubicLightValueBounds";
import { appendLightKeyValueFaults } from "./appendLightKeyValueFaults";

/**
 * Every keyframe value of one light track, held to the property's own bounds:
 * the same `validateRange` call, with the same numbers, the scene gate makes on
 * the staged light. A film must not be able to state through time what
 * `commitScene` refuses outright.
 *
 * A `cubicspline` interleaves in-tangent, value, and out-tangent per keyframe.
 * Tangents are derivatives and remain unbounded; the key values and the curve
 * they produce do not. Its interior extrema are the roots of the Hermite
 * polynomial's derivative, evaluated through the SAME cubicHermiteValue
 * playback uses (#1371).
 */
export function appendLightValueBounds(
  track: IAutoMovieTrack,
  property: AutoMovieLightProperty,
  path: string,
  violations: IAutoMovieConstraintViolation[],
): void {
  const { bounds, valueType }: IAutoMovieLightChannelProperty =
    animatedLightProperties[property];
  if (track.interpolation === "cubicspline") {
    appendCubicLightValueBounds(
      track,
      property,
      bounds,
      valueType,
      path,
      violations,
    );
    return;
  }
  track.values.forEach((value: number, k: number): void => {
    // Finiteness belongs to the shared track-shape contract
    // (`clipTrackShapeFaults`), which reports it at this very path. Adding a
    // range verdict on top would read as two separate faults for one mistake.
    validateRange(
      value,
      `${path}.values[${k}]`,
      bounds.min,
      bounds.max,
      `light ${property}`,
      violations,
      bounds.inclusiveMin,
    );
  });
  appendLightKeyValueFaults(track, property, path, false, violations);
}
