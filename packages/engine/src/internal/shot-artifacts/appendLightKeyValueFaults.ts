import type {
  AutoMovieLightProperty,
  IAutoMovieConstraintViolation,
  IAutoMovieLightChannelProperty,
  IAutoMovieTrack,
} from "@automovie/interface";

import { animatedLightProperties } from "../animation-channels/animatedLightProperties";
import { channelValueWidth } from "../motion-validation/channelValueWidth";
import { pushViolation } from "../validation-shared/pushViolation";

/**
 * The whole-value rule of one light property
 * (IAutoMovieLightChannelProperty.valueFault), applied to every keyframe
 * of one track.
 *
 * Separate from the per-component pass because it reads a keyframe as a unit: a
 * light `rotation` is unit-length or it is not, and that question cannot be
 * asked one component at a time. `cubic` says where the value sits inside a
 * stored keyframe, which is the whole difference between the two payload
 * layouts — a `cubicspline` keyframe is in-tangent / value / out-tangent, so
 * the value starts one width in. Tangents are derivatives and carry no such
 * rule.
 *
 * A payload whose length is not a whole number of keyframes states no keyframe
 * to judge; the shared shape gate has already refused it, and slicing one out
 * of it anyway would report a fault about a value the author never wrote.
 */
export function appendLightKeyValueFaults(
  track: IAutoMovieTrack,
  property: AutoMovieLightProperty,
  path: string,
  cubic: boolean,
  violations: IAutoMovieConstraintViolation[],
): void {
  const { valueFault }: IAutoMovieLightChannelProperty =
    animatedLightProperties[property];
  if (valueFault === undefined) return;
  // The width the shared track-shape contract measures this channel by.
  const width: number = channelValueWidth(track.channel)!;
  const stride: number = cubic ? width * 3 : width;
  const values: number[] = track.values;
  if (values.length === 0 || values.length % stride !== 0) return;
  for (let key: number = 0; key * stride < values.length; ++key) {
    const base: number = key * stride + (cubic ? width : 0);
    const value: number[] = values.slice(base, base + width);
    const fault: string | null = valueFault(value);
    if (fault !== null)
      pushViolation(
        violations,
        "range",
        `${path}.values`,
        `light ${property} keyframe ${key} ${fault}`,
        value,
      );
  }
}
