/**
 * Mount one layer of a captured person, or leave it out where it cannot be made.
 *
 * Release a failed layer. Report both the original failure and any cleanup
 * failure to the caller, or to standard error for a diagnostic capture.
 *
 * @param name The layer, as the message names it.
 * @param make Makes the layer.
 * @param apply Gives the layer what it draws.
 * @param report Receives failures when the caller requires this layer.
 * @returns The layer, or nothing where the person is drawn without it.
 */
export function mountHumanCaptureLayer<Layer extends { dispose(): void }>(
  name: string,
  make: () => Layer,
  apply: (layer: Layer) => void = (): void => {},
  report?: (failure: Error) => void,
): Layer | undefined {
  let layer: Layer | undefined;
  try {
    layer = make();
    apply(layer);
    return layer;
  } catch (error) {
    if (!report) console.error(`The person is drawn without ${name}:`, error);
    try {
      layer?.dispose();
    } catch (cleanup) {
      if (!report) console.error(`What was left out, ${name}, was not released whole:`, cleanup);
      report?.(new Error(`Disposing ${name}: ${String(cleanup)}`, { cause: cleanup }));
    }
    report?.(new Error(`Mounting ${name}: ${String(error)}`, { cause: error }));
    return undefined;
  }
}
