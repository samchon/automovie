/** Move patterns below a folder and keep each leading `!` in front. */
export function prefixFiles(
  folder: string,
  files: readonly string[],
): string[] {
  return files.map((file: string): string =>
    file.startsWith("!") ? `!${folder}/${file.slice(1)}` : `${folder}/${file}`,
  );
}
