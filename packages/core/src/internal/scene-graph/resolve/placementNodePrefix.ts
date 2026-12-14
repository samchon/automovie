/**
 * Return the shared node-name prefix for children of a placement.
 *
 * Append one slash to the supplied placement ID. Scene lowering, profile
 * binding and clip channels use this spelling.
 */
export function placementNodePrefix(placement: string): string {
  return `${placement}/`;
}
