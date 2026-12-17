import { AutoMovieCorePicture, AutoMovieCoreText } from "@automovie/core";

import { digestSkinField } from "./digestSkinField";

/** Keep list order and signed zero, sorting record keys recursively. */
export function digestSkinArgument(input: unknown): string {
  const json: string = JSON.stringify(input, (
    key: string,
    value: unknown,
  ): unknown => {
    if (Object.is(value, -0)) return { negativeZero: true };
    if (Array.isArray(value))
      return key === "positions" || key === "indices" ? digestSkinField(value) : value;
    if (value === null || typeof value !== "object") return value;
    const record: Record<string, unknown> = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record)
        .sort(AutoMovieCoreText.compareCodeUnits)
        .map((name: string): [string, unknown] => [name, record[name]]),
    );
  });
  return AutoMovieCorePicture.digestAutoMovieBytes(
    new TextEncoder().encode(json),
  );
}
