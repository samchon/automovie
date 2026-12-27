/**
 * Keep the first two substitutions in the factor's own layout. A third
 * solve pays for packing once, for this numerical factor only.
 */
export function readKktPanel(
  pack: () => Float64Array,
): () => Float64Array | undefined {
  let remaining = 2;
  let panel: Float64Array | undefined;
  return () => {
    if (remaining) {
      --remaining;
      return undefined;
    }
    panel ??= pack();
    return panel;
  };
}
