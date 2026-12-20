/** Preserve literal placement ids, including interior slashes, in scene and animation names. */
export function placementNodePrefix(placement: string): string {
  return placement + "/";
}
