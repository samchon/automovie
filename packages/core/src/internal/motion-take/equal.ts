/**
 * Compare one independently measured persisted identity.
 */
export function equal(path: string, saved: unknown, current: unknown): void {
  if (saved !== current)
    throw new Error(`take-provenance: ${path} changed since save`);
}
