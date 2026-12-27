/** Keep one changed file open at a time, in the order used by the capture digest. */
export async function hashCaptureFiles(
  changed: readonly string[],
  read: (name: string) => Promise<string | null>,
): Promise<[string, string | null][]> {
  const files: [string, string | null][] = [];
  for (const name of changed) files.push([name, await read(name)]);
  return files;
}
