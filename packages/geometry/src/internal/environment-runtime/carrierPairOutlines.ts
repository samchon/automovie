import type {
  IAutoMovieEnvironmentCarrierSection,
  IAutoMovieVector2,
} from "@automovie/interface";

/**
 * Validate and lower a paired rectangular rail section into its two closed
 * cross-section outlines ordered from `-gauge / 2` to `+gauge / 2` with tops
 * at `y = 0`. Returns `null` when any dimension is invalid.
 */
export function carrierPairOutlines(
  pair: IAutoMovieEnvironmentCarrierSection.IPair,
  tell: (
    field: "gauge" | "width" | "height",
    reason: string,
    value: number,
  ) => void,
): readonly (readonly IAutoMovieVector2[])[] | null {
  const { gauge, width, height } = pair;
  const widthOk: boolean = width > 0 && width !== Infinity;
  const heightOk: boolean = height > 0 && height !== Infinity;
  const gaugeOk: boolean = gauge > 0 && gauge !== Infinity;
  let valid: boolean = true;
  if (!widthOk) {
    tell("width", "Expected a positive finite rail width.", width);
    valid = false;
  }
  if (!heightOk) {
    tell("height", "Expected a positive finite rail height.", height);
    valid = false;
  }
  if (!gaugeOk) {
    tell("gauge", "Expected a positive finite rail gauge.", gauge);
    valid = false;
  } else if (widthOk && gauge <= width) {
    tell("gauge", "Expected rail gauge strictly greater than rail width.", gauge);
    valid = false;
  }
  if (!valid) return null;
  const halfGauge: number = gauge / 2;
  const halfWidth: number = width / 2;
  return [-halfGauge, halfGauge].map((center): readonly IAutoMovieVector2[] => {
    const minX: number = center - halfWidth;
    const maxX: number = center + halfWidth;
    return [
      { x: minX, y: -height },
      { x: maxX, y: -height },
      { x: maxX, y: 0 },
      { x: minX, y: 0 },
    ];
  });
}
