import type {
  IAutoMovieMaterialLayer,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/*
 * Refuse a wrapping layer that sits behind a layer stopping at the jamb.
 *
 * Lining an opening is a run that starts at a face: a layer cannot turn the
 * corner into the reveal if the layer in front of it already ended there. A
 * buried wrap would otherwise be counted into the finished opening size and
 * quietly narrow a door nothing actually lines.
 */
export function appendWrapDefects(
  layers: readonly IAutoMovieMaterialLayer[],
  collector: IAutoMovieViolationCollector,
  root: string,
): void {
  // The wrapping runs that start at the first and at the last face; the tail
  // never reaches into the lead, so an all-wrapping stack is counted once.
  let lead: number = 0;
  while (lead < layers.length && layers[lead]!.wrapsOpening) lead += 1;
  let tail: number = 0;
  while (
    tail < layers.length - lead &&
    layers[layers.length - 1 - tail]!.wrapsOpening
  )
    tail += 1;
  layers.forEach((layer: IAutoMovieMaterialLayer, index: number): void => {
    if (!layer.wrapsOpening) return;
    if (index < lead || index >= layers.length - tail) return;
    collector.push(
      "type",
      `${root}.layers[${index}].wrapsOpening`,
      `material layer "${layer.id}" wraps an opening from behind a layer that stops at the jamb`,
      layer.wrapsOpening,
    );
  });
}
