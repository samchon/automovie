/** Move patterns below a folder and keep each leading `!` in front. */
export function prefixFiles(
  folder: string,
  files: readonly string[],
): string[] {
  let normalized: string = folder.replaceAll("\\", "/");
  while (normalized.startsWith("./")) normalized = normalized.slice(2);
  normalized = normalized.replace(/\/+$/u, "");
  if (normalized === "" || normalized === ".") return [...files];
  return files.map((file: string): string =>
    file.startsWith("!")
      ? `!${normalized}/${file.slice(1)}`
      : `${normalized}/${file}`,
  );
}
