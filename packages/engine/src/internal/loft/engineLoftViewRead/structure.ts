import type { IAutoMovieLoftViewSource, IAutoMovieViewOutline } from "@automovie/interface";

/*
 * Refuse a malformed source or station by the rule it breaks.
 */
export function structure(source: IAutoMovieLoftViewSource.ISource): void {
  if (
    source.extents.length !== 4 ||
    source.domain.length !== 2 ||
    source.domain[1] <= source.domain[0] ||
    source.caps.length > 2
  )
    throw new Error("The present view source is malformed.");
  if (
    source.fullness.kind === "top"
      ? source.fullness.shoulders.length !== 4
      : source.fullness.departures !== null &&
        source.fullness.departures.length !== 4
  )
    throw new Error("The present fullness source has no four-quarter layout.");

  // A split-quarter or touch-offset section closes its pole as it stands: the
  // four-quarter cap law blends quarter shoulders toward the ellipse, which
  // names no piece of a split quarter, so `chained` sources skip that blend.
  if (
    source.fullness.kind === "top" &&
    (source.fullness.touch !== null ||
      source.fullness.splits !== null ||
      source.fullness.pieces !== null)
  ) {
    if (source.fullness.touch !== null && source.fullness.touch.length !== 4)
      throw new Error("The present touch source has no four-guide layout.");
    if (
      source.fullness.splits !== null &&
      (source.fullness.splits.length !== 4 ||
        source.fullness.splits.some(
          (split: readonly IAutoMovieViewOutline.IOutline[]): boolean =>
            split.length !== 4,
        ))
    )
      throw new Error(
        "The present split source has no four-quarter, four-role layout.",
      );
    if (
      source.fullness.pieces !== null &&
      (source.fullness.pieces.length !== 4 ||
        source.fullness.pieces.some(
          (
            list: readonly (readonly IAutoMovieViewOutline.IOutline[])[],
          ): boolean =>
            list.some(
              (split: readonly IAutoMovieViewOutline.IOutline[]): boolean =>
                split.length !== 4,
            ),
        ))
    )
      throw new Error(
        "The present split-list source has no four-quarter layout of four-role points.",
      );
  }
  const poles: Set<number> = new Set();
  for (const entry of source.caps) {
    if (
      entry === null ||
      entry === undefined ||
      !source.domain.includes(entry.pole) ||
      poles.has(entry.pole)
    )
      throw new Error("A present cap has no unique declared domain endpoint.");
    poles.add(entry.pole);
    if (entry.span === null) {
      if (entry.near !== null)
        throw new Error("A constant cap has an inconsistent support endpoint.");
    } else if (
      entry.span <= 0 ||
      entry.near === null ||
      entry.span !== Math.abs(entry.near - entry.pole) ||
      !(entry.pole === source.domain[0]
        ? entry.near > entry.pole
        : entry.near < entry.pole)
    )
      throw new Error(
        "A present cap has no consistent positive source-knot span.",
      );
  }
  if (
    source.caps.length === 2 &&
    source.caps.every(
      (entry: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
        entry.span !== null,
    )
  ) {
    const lower: IAutoMovieLoftViewSource.ISource["caps"][number] =
      source.caps.find(
        (entry: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
          entry.pole === source.domain[0],
      )!;
    const upper: IAutoMovieLoftViewSource.ISource["caps"][number] =
      source.caps.find(
        (entry: IAutoMovieLoftViewSource.ISource["caps"][number]): boolean =>
          entry.pole === source.domain[1],
      )!;
    if (lower.near! > upper.near!)
      throw new Error(
        "Present cap supports overlap and do not admit a regular maximum source2.",
      );
  }
}
