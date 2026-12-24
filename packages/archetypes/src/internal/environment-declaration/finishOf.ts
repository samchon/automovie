import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

/**
 * The finish of a face whose color its author states apart from the rest. What is
 * made of a stated material looks like that material, and anything else is dull and
 * no metal, save where the author says otherwise.
 */
export function finishOf(
  color: string,
  stated: Omit<IAutoMovieEnvironmentFinish, "color"> = {},
): IAutoMovieEnvironmentFinish {
  return {
    color,
    ...(stated.material === undefined ? { metallic: 0, roughness: 1 } : {}),
    ...stated,
  };
}
