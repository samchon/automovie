/** The same weights for the channels of both sides, such as `mouthSmile` for `mouthSmileLeft` and `mouthSmileRight`. */
export function pair(
  weights: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    Object.entries(weights).flatMap(([key, weight]) => [
      [`${key}Left`, weight],
      [`${key}Right`, weight],
    ]),
  );
}
