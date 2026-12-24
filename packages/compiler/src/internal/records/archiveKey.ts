/** Name a computation and the version of its input. */
export function archiveKey(name: string, version: string): string {
  return JSON.stringify([name, version]);
}
