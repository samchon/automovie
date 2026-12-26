/** Move patterns below a folder and keep each leading `!` in front. */
export function prefixFiles(
  folder: string,
  files: readonly string[],
): string[] {
  let normalized: string = folder.replaceAll("\\", "/");
  while (normalized.startsWith("./")) normalized = normalized.slice(2);
  normalized = normalized.replace(/\/+$/u, "");
  return files.map((file: string): string => {
    const exclude: boolean = file.startsWith("!");
    let body: string = (exclude ? file.slice(1) : file).replaceAll("\\", "/");
    while (body.startsWith("./")) body = body.slice(2);
    const prefixed: string =
      normalized === "" || normalized === "." ? body : `${normalized}/${body}`;
    return exclude ? `!${prefixed}` : prefixed;
  });
}
