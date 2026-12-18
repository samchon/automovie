import type {
  AutoMovieLightProperty,
  IAutoMovieConstraintViolation,
  IAutoMovieLightChannelProperty,
  IAutoMovieTrack,
} from "@automovie/interface";

import { prepareCubicHermiteValue } from "../interpolation/interpolation/prepareCubicHermiteValue";
import { channelValueWidth } from "../motion-validation/channelValueWidth";
import { interiorQuadraticRoots } from "../polynomial-roots/interiorQuadraticRoots";
import { validateRange } from "../validation-diagnostics/validateRange";
import { pushViolation } from "../validation-shared/pushViolation";
import { appendLightKeyValueFaults } from "./appendLightKeyValueFaults";
import { prepareLightValueInBounds } from "./prepareLightValueInBounds";

/**
 * Validate cubic key values and every interior Hermite extremum.
 */
export function appendCubicLightValueBounds(
  track: IAutoMovieTrack,
  property: AutoMovieLightProperty,
  bounds: IAutoMovieLightChannelProperty["bounds"],
  valueType: IAutoMovieLightChannelProperty["valueType"],
  path: string,
  violations: IAutoMovieConstraintViolation[],
): void {
  const times: number[] = track.times;
  const values: number[] = track.values;
  // The width the shared track-shape contract measures this channel by.
  const width: number = channelValueWidth(track.channel)!;
  const stride: number = width * 3;
  // The shared clip-shape gate owns every malformed case. Stop here rather
  // than deriving ranges from a stride or clock it has already refused.
  if (
    times.length === 0 ||
    values.length !== times.length * stride ||
    times.some(
      (time: number, index: number): boolean =>
        index > 0 && time <= times[index - 1]!,
    )
  )
    return;

  let keysInBounds: boolean = true;
  const inBounds: (value: number) => boolean =
    prepareLightValueInBounds(bounds);
  for (let key: number = 0; key < times.length; ++key)
    for (let component: number = 0; component < width; ++component) {
      const index: number = key * stride + width + component;
      const value: number = values[index]!;
      if (!inBounds(value)) keysInBounds = false;
      validateRange(
        value,
        `${path}.values[${index}]`,
        bounds.min,
        bounds.max,
        `light ${property}`,
        violations,
        bounds.inclusiveMin,
      );
    }
  appendLightKeyValueFaults(track, property, path, true, violations);
  if (!keysInBounds) return;
  // A rotation is renormalized AT PLAYBACK: `sampleClip`'s `cubicHermite` puts
  // an interpolated quaternion back on the unit sphere before anything reads
  // it, so the value the film actually plays is unit at every interior instant
  // and every component of it is inside `[-1, 1]` by construction. The Hermite
  // overshoot this analysis hunts for therefore cannot reach the light, and
  // reporting it would refuse a declaration that renders correctly. The keys
  // themselves are still judged above, because the sampler returns a boundary
  // key VERBATIM, without that renormalization.
  if (valueType === "quaternion") return;

  for (let segment: number = 0; segment + 1 < times.length; ++segment) {
    const span: number = times[segment + 1]! - times[segment]!;
    for (let component: number = 0; component < width; ++component) {
      const leftBase: number = segment * stride;
      const rightBase: number = (segment + 1) * stride;
      const left: number = values[leftBase + width + component]!;
      const outTangent: number = values[leftBase + 2 * width + component]!;
      const right: number = values[rightBase + width + component]!;
      const inTangent: number = values[rightBase + component]!;
      // Derivative of the shared Hermite cubic in normalized segment time.
      const a: number =
        6 * left + 3 * span * outTangent - 6 * right + 3 * span * inTangent;
      const b: number =
        -6 * left - 4 * span * outTangent + 6 * right - 2 * span * inTangent;
      const c: number = span * outTangent;
      const read: (u: number) => number = prepareCubicHermiteValue(
        left,
        outTangent,
        right,
        inTangent,
        span,
      );
      for (const t of interiorQuadraticRoots(a, b, c)) {
        const value: number = read(t);
        if (inBounds(value)) continue;
        pushViolation(
          violations,
          "range",
          `${path}.values`,
          `light ${property} cubicspline segment ${segment} component ${component} leaves its documented range at t=${t} (value ${value})`,
          value,
        );
      }
    }
  }
}
