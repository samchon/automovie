/**
 * Encodes a relative file path as a stable outline H3 anchor without losing
 * folder identity.
 */
export function layerEntryAnchor(file: string): string {
  return file.replace(/\.md$/u, "").replaceAll("/", "--");
}
